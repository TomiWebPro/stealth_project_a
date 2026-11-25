"""Authoritative workspace feed-directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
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
_KEYS = {"feeds", "total_items", "latest_day", "generated_at"}
_ENTRY_KEYS = {"domain", "total", "newest_day"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/feeds", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Feed Directory Project", now=None):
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


def _canonical_feed_total(client, route, **params):
    response = client.get(f"{PREFIX}/{route}/feed", params=params)
    assert response.status_code == 200, response.text
    return response.json()["total"]


def _calendar_newest_day(client, route, **params):
    response = client.get(f"{PREFIX}/{route}/calendar", params=params)
    assert response.status_code == 200, response.text
    days = response.json()["days"]
    return days[0]["date"] if days else None


def test_workspace_feeds_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["feeds"]] == list(_DOMAINS)
    for entry in body["feeds"]:
        assert set(entry) == _ENTRY_KEYS
        assert entry["total"] == 0
        assert entry["newest_day"] is None
    assert body["total_items"] == 0
    assert body["latest_day"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_feeds_aggregates_canonical_derivations(client):
    _clear(client)
    project = _project(client)
    day2 = utcnow()
    day1 = day2 - timedelta(days=1)
    _asset(client, project.id, now=day1)
    _asset(client, project.id, now=day2)
    _job(client, project.id, now=day1)
    _comment(client, project.id, now=day1)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["feeds"]}
    assert [entry["domain"] for entry in body["feeds"]] == list(_DOMAINS)

    # Each bucket agrees with the matching canonical feed + calendar endpoints.
    assert entries["asset"]["total"] == _canonical_feed_total(client, "assets") == 2
    assert entries["job"]["total"] == _canonical_feed_total(client, "jobs") == 1
    assert entries["comment"]["total"] == _canonical_feed_total(client, "comments") == 1
    assert entries["asset"]["newest_day"] == _calendar_newest_day(client, "assets")
    assert entries["job"]["newest_day"] == _calendar_newest_day(client, "jobs")
    assert entries["comment"]["newest_day"] == _calendar_newest_day(client, "comments")
    # The timeline domain is a real feed too; it must be populated by these rows.
    assert entries["timeline"]["total"] >= 3

    assert body["total_items"] == sum(entry["total"] for entry in body["feeds"])
    assert body["latest_day"] == max(
        (entry["newest_day"] for entry in body["feeds"] if entry["newest_day"]),
        default=None,
    )
    assert body["latest_day"] is not None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_feeds_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total_items"] == _canonical_feed_total(client, "assets") == 1
    assert body["latest_day"] == _calendar_newest_day(client, "assets")
    assert [
        (entry["domain"], entry["total"], entry["newest_day"])
        for entry in body["feeds"]
    ] == [
        (
            domain,
            1 if domain == "asset" else 0,
            _calendar_newest_day(client, "assets") if domain == "asset" else None,
        )
        for domain in _DOMAINS
    ]
    assert response.headers["X-Request-ID"]


def test_workspace_feeds_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p2.id, now=now)

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    entries = {entry["domain"]: entry for entry in scoped.json()["feeds"]}
    assert entries["asset"]["total"] == _canonical_feed_total(
        client, "assets", project_id=p1.id
    ) == 1
    assert entries["asset"]["newest_day"] == _calendar_newest_day(
        client, "assets", project_id=p1.id
    )
    # Org/global domains have no project axis and are skipped under a scope.
    for domain in _GLOBAL:
        assert entries[domain]["total"] == 0
        assert entries[domain]["newest_day"] is None
    assert scoped.json()["total_items"] == sum(
        entry["total"] for entry in scoped.json()["feeds"]
    )

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_feeds_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_feeds_is_deterministic_across_calls(client):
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
