"""Authoritative workspace statistics rollup endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_DOMAINS = (
    "activity",
    "asset",
    "collaboration",
    "comment",
    "conversation",
    "event",
    "extension",
    "job",
    "lineage",
    "membership",
    "message",
    "orchestration",
    "organization",
    "pipeline",
    "project",
    "publish",
    "retry",
    "search",
    "tag",
    "timeline",
    "upload",
    "user",
    "version",
)
_KEYS = {"by_domain", "total", "generated_at"}
_COUNT_KEYS = {"domain", "count"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Stats Project", now=None):
    from app.schemas.auth import Project
    from app.storage.base import Collections

    now = now or utcnow()
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        description="A seeded project",
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.PROJECTS, project.id, project)
    return project


def _asset(client, project_id, *, now=None, name="Character sheet"):
    from app.schemas.asset import Asset, StorageRef
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name=name,
        status="ready",
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset)
    return asset


def _job(client, project_id, *, now=None, status="succeeded"):
    from app.schemas.operation import Job
    from app.storage.base import Collections

    now = now or utcnow()
    job = Job(
        id=uuid4(),
        project_id=project_id,
        operation_id="text-to-image",
        schema_version="1.0.0",
        status=status,
        created_by=uuid4(),
        created_at=now,
    )
    _put(client, Collections.JOBS, job.id, job)
    return job


def _comment(client, project_id, *, now=None, body="Looks good"):
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    now = now or utcnow()
    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        author_id=uuid4(),
        body=body,
        created_at=now,
    )
    _put(client, Collections.COMMENTS, comment.id, comment)
    return comment


def _canonical(client, route, field, **params):
    response = client.get(f"{PREFIX}/{route}/stats", params=params)
    assert response.status_code == 200, response.text
    return response.json()[field]


def test_workspace_stats_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["total"] == 0
    assert [(b["domain"], b["count"]) for b in body["by_domain"]] == [
        (domain, 0) for domain in _DOMAINS
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_stats_aggregates_canonical_domain_stats(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for _ in range(2):
        _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    _job(client, project.id, now=now, status="failed")
    _comment(client, project.id, now=now)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    for bucket in body["by_domain"]:
        assert set(bucket) == _COUNT_KEYS

    # Each headline count agrees with the matching canonical domain stats endpoint.
    counts = {b["domain"]: b["count"] for b in body["by_domain"]}
    assert counts["asset"] == _canonical(client, "assets", "total") == 2
    assert counts["job"] == _canonical(client, "jobs", "total") == 2
    assert counts["comment"] == _canonical(client, "comments", "total_comments") == 1
    assert [b["domain"] for b in body["by_domain"]] == list(_DOMAINS)
    assert body["total"] == sum(counts.values())
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_stats_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == _canonical(client, "assets", "total") == 1
    assert [(b["domain"], b["count"]) for b in body["by_domain"]] == [
        (domain, 1 if domain == "asset" else 0) for domain in _DOMAINS
    ]
    assert response.headers["X-Request-ID"]


def test_workspace_stats_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p2.id, now=now)

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    counts = {b["domain"]: b["count"] for b in scoped.json()["by_domain"]}
    assert counts["asset"] == _canonical(client, "assets", "total", project_id=p1.id) == 1
    # Org/global domains have no project axis and are skipped under a scope.
    for domain in ("organization", "user", "project", "membership", "extension"):
        assert counts[domain] == 0
    assert scoped.json()["total"] == sum(counts.values())

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_stats_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_stats_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
