"""Authoritative workspace command-center overview endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {
    "project_id",
    "project_name",
    "counts",
    "health",
    "recent_activity",
    "generated_at",
}
_COUNT_KEYS = {
    "projects",
    "assets",
    "conversations",
    "jobs",
    "comments",
    "enabled_extensions",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/workspace/overview", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201, response.text
    return response.json()


def _asset(client, project_id, name, *, tags=None, deleted=False):
    from app.schemas.asset import Asset
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    asset = Asset(
        id=uuid4(),
        project_id=UUID(project_id),
        type="image",
        name=name,
        storage={
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 0,
            "content_type": "image/png",
        },
        tags=tags or [],
        creator_id=uuid4(),
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    if deleted:
        asset.status = "deleted"
    client.app.state.store.put(
        Collections.ASSETS, str(asset.id), asset.model_dump(mode="json")
    )
    return asset


def _job(client, project_id):
    from app.schemas.common import utcnow
    from app.schemas.operation import Job
    from app.storage.base import Collections

    job = Job(
        id=uuid4(),
        project_id=UUID(project_id),
        operation_id="text-to-text",
        schema_version="1.0.0",
        status="queued",
        created_by=uuid4(),
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.JOBS, str(job.id), job.model_dump(mode="json")
    )
    return job


def _conversation(client, project_id):
    from app.schemas.common import utcnow
    from app.schemas.conversation import Conversation
    from app.storage.base import Collections

    conversation = Conversation(
        id=uuid4(),
        project_id=UUID(project_id),
        title="Chat",
        created_by=uuid4(),
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.CONVERSATIONS,
        str(conversation.id),
        conversation.model_dump(mode="json"),
    )
    return conversation


def _comment(client, project_id):
    from app.schemas.common import utcnow
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    comment = Comment(
        id=uuid4(),
        project_id=UUID(project_id),
        author_id=uuid4(),
        body="hello",
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.COMMENTS, str(comment.id), comment.model_dump(mode="json")
    )
    return comment


def _provider(client):
    from app.schemas.provider import Provider
    from app.storage.base import Collections

    provider = Provider(id="local-a", name="Local A", location="local", status="available")
    client.app.state.store.put(
        Collections.PROVIDERS, provider.id, provider.model_dump(mode="json")
    )
    return provider


def _extension(client):
    from app.schemas.common import utcnow
    from app.schemas.provider import Extension, ExtensionManifest, ExtensionRequirements
    from app.storage.base import Collections

    manifest = ExtensionManifest(
        id="ext-a",
        name="Extension A",
        version="1.0.0",
        publisher="studio",
        type="ui",
        requirements=ExtensionRequirements(app_versions=">=1.0"),
    )
    extension = Extension(
        manifest=manifest,
        status="enabled",
        installed_at=utcnow(),
        signed=True,
        verified=True,
    )
    client.app.state.store.put(
        Collections.EXTENSIONS, "ext-a", extension.model_dump(mode="json")
    )
    return extension


def test_workspace_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["project_id"] is None
    assert body["project_name"] is None
    assert set(body["counts"]) == _COUNT_KEYS
    assert all(value == 0 for value in body["counts"].values())
    assert body["health"]["ready"] is False  # no available provider
    assert "no_available_provider" in body["health"]["issues"]
    assert body["recent_activity"] == []
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_overview_counts_agree_with_canonical_endpoints(client):
    _clear(client)
    p1 = _project(client, "Alpha")
    p2 = _project(client, "Beta")
    _asset(client, p1["id"], "live")
    _asset(client, p2["id"], "gone", deleted=True)  # excluded everywhere
    _job(client, p1["id"])
    _conversation(client, p1["id"])
    _comment(client, p1["id"])
    _provider(client)
    _extension(client)

    response = _overview(client)
    assert response.status_code == 200, response.text
    body = response.json()
    counts = body["counts"]

    assert counts["projects"] == len(client.get(f"{PREFIX}/projects").json())
    assert counts["assets"] == len(client.get(f"{PREFIX}/assets").json())
    assert counts["jobs"] == len(client.get(f"{PREFIX}/jobs").json())
    assert counts["conversations"] == len(client.get(f"{PREFIX}/conversations").json())
    assert counts["comments"] == client.get(f"{PREFIX}/comments/feed").json()["total"]
    assert counts["enabled_extensions"] == 1


def test_workspace_overview_health_block_agrees_with_health_endpoint(client):
    _clear(client)
    p1 = _project(client, "Alpha")
    _asset(client, p1["id"], "live")
    _job(client, p1["id"])
    _provider(client)
    _extension(client)

    snapshot = _overview(client).json()["health"]
    standalone = client.get(f"{PREFIX}/workspace/health").json()
    for key in ("providers", "jobs", "storage", "extensions", "issues", "ready"):
        assert snapshot[key] == standalone[key], key


def test_workspace_overview_recent_activity_agrees_with_activity_feed(client):
    _clear(client)
    p1 = _project(client, "Alpha")
    _asset(client, p1["id"], "a")
    _asset(client, p1["id"], "b")
    _job(client, p1["id"])

    snapshot = _overview(client, recent_limit=2).json()["recent_activity"]
    feed = client.get(f"{PREFIX}/activity", params={"limit": 2}).json()["events"]
    assert snapshot == feed
    assert len(snapshot) == 2
    # Newest-first with a stable id tie-break.
    ids = [event["id"] for event in snapshot]
    assert ids == sorted(ids, reverse=True)


def test_workspace_overview_project_scope_narrows_snapshot(client):
    _clear(client)
    p1 = _project(client, "Alpha")
    p2 = _project(client, "Beta")
    _asset(client, p1["id"], "a1")
    _asset(client, p1["id"], "a2")
    _asset(client, p2["id"], "b1")
    _job(client, p1["id"])
    _job(client, p2["id"])
    _comment(client, p1["id"])
    _comment(client, p2["id"])
    _provider(client)
    _extension(client)

    response = _overview(client, project_id=p1["id"])
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["project_id"] == p1["id"]
    assert body["project_name"] == "Alpha"
    counts = body["counts"]
    assert counts["projects"] == 1
    assert counts["assets"] == 2
    assert counts["jobs"] == 1
    assert counts["comments"] == 1
    # Provider/extension trust stays workspace-wide, matching /workspace/health.
    assert counts["enabled_extensions"] == 1
    assert body["health"]["providers"]["total"] == 1
    # Activity page is scoped to the project.
    assert all(event["project_id"] == p1["id"] for event in body["recent_activity"])


def test_workspace_overview_unknown_project_uses_shared_404(client):
    _clear(client)
    response = _overview(client, project_id=str(uuid4()))
    assert response.status_code == 404
    body = response.json()["error"]
    assert body["code"] == "project_not_found"
    assert response.headers["X-Request-ID"]


def test_workspace_overview_malformed_project_uses_shared_422(client):
    _clear(client)
    response = _overview(client, project_id="not-a-uuid")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_workspace_overview_recent_limit_bounds(client):
    _clear(client)
    assert _overview(client, recent_limit=0).status_code == 422
    assert _overview(client, recent_limit=51).status_code == 422

    p1 = _project(client, "Alpha")
    for index in range(4):
        _asset(client, p1["id"], f"asset-{index}")
    body = _overview(client, recent_limit=3).json()
    assert len(body["recent_activity"]) == 3
    # Counts stay whole-scope and are never bounded by the page.
    assert body["counts"]["assets"] == 4


def test_workspace_overview_deleted_assets_excluded_from_counts(client):
    _clear(client)
    p1 = _project(client, "Alpha")
    _asset(client, p1["id"], "live")
    _asset(client, p1["id"], "gone", deleted=True)
    body = _overview(client).json()
    assert body["counts"]["assets"] == 1
    assert body["health"]["storage"]["object_count"] == 1
