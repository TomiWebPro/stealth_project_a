"""Authoritative workspace calendar endpoint tests (success + failure paths)."""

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
_ROUTE = {
    "activity": "activity",
    "asset": "assets",
    "collaboration": "collaboration",
    "comment": "comments",
    "conversation": "conversations",
    "event": "events",
    "extension": "extensions",
    "job": "jobs",
    "lineage": "lineage",
    "membership": "memberships",
    "message": "messages",
    "orchestration": "orchestration",
    "organization": "orgs",
    "pipeline": "pipelines",
    "project": "projects",
    "publish": "publishes",
    "retry": "retries",
    "search": "search",
    "tag": "tags",
    "timeline": "timeline",
    "upload": "uploads",
    "user": "users",
    "version": "versions",
}
_KEYS = {"days", "total", "total_events", "by_domain", "generated_at"}
_DAY_KEYS = {"date", "count", "by_domain"}
_COUNT_KEYS = {"domain", "count"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/calendar", params=params)


def _domain_calendar(client, domain, **params):
    response = client.get(f"{PREFIX}/{_ROUTE[domain]}/calendar", params=params)
    assert response.status_code == 200, response.text
    return response.json()


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Calendar Project", now=None):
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


def test_workspace_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_events"] == 0
    assert [(b["domain"], b["count"]) for b in body["by_domain"]] == [
        (domain, 0) for domain in _DOMAINS
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_calendar_aggregates_per_domain_calendars(client):
    _clear(client)
    project = _project(client, "Aggregate")
    base = utcnow().replace(hour=12, minute=0, second=0, microsecond=0)
    _asset(client, project.id, now=base)
    _asset(client, project.id, now=base + timedelta(days=1))
    _job(client, project.id, now=base)
    _comment(client, project.id, now=base + timedelta(days=2))

    response = _board(client, days=365)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    for day in body["days"]:
        assert set(day) == _DAY_KEYS
        for bucket in day["by_domain"]:
            assert set(bucket) == _COUNT_KEYS

    # Every aggregated day/count agrees with the matching canonical domain calendar.
    for domain in ("asset", "job", "comment", "project"):
        canonical = _domain_calendar(client, domain, limit=365)
        expected = {d["date"]: d["count"] for d in canonical["days"]}
        actual = {}
        for day in body["days"]:
            count = next(
                b["count"] for b in day["by_domain"] if b["domain"] == domain
            )
            if count:
                actual[day["date"]] = count
        assert actual == expected, domain

    dates = [d["date"] for d in body["days"]]
    assert dates == sorted(dates, reverse=True)
    assert body["total"] == len(body["days"])
    assert body["total_events"] == sum(d["count"] for d in body["days"])
    assert sum(b["count"] for b in body["by_domain"]) == body["total_events"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_calendar_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client, "Filtered")
    base = utcnow().replace(hour=12, minute=0, second=0, microsecond=0)
    _asset(client, project.id, now=base)
    _job(client, project.id, now=base + timedelta(days=1))

    response = _board(client, domain="asset", days=365)
    assert response.status_code == 200, response.text
    body = response.json()
    canonical = _domain_calendar(client, "asset", limit=365)
    assert body["total_events"] == canonical["total_assets"] == 1
    assert [(d["date"], d["count"]) for d in body["days"]] == [
        (d["date"], d["count"]) for d in canonical["days"]
    ]
    for day in body["days"]:
        for bucket in day["by_domain"]:
            assert bucket["count"] == (1 if bucket["domain"] == "asset" else 0)
    assert [(b["domain"], b["count"]) for b in body["by_domain"]] == [
        (domain, 1 if domain == "asset" else 0) for domain in _DOMAINS
    ]


def test_workspace_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    base = utcnow().replace(hour=12, minute=0, second=0, microsecond=0)
    _asset(client, p1.id, now=base)
    _asset(client, p2.id, now=base + timedelta(days=1))

    response = _board(client, project_id=p1.id, days=365)
    assert response.status_code == 200, response.text
    body = response.json()
    canonical = _domain_calendar(client, "asset", project_id=p1.id, limit=365)
    # Other project-scoped domains (project/timeline/search) also derive from the
    # seeded project, so total_events is larger than the asset bucket; each
    # domain bucket still agrees with its own scoped calendar.
    assert canonical["total_assets"] == 1
    assert next(b["count"] for b in body["by_domain"] if b["domain"] == "asset") == 1
    assert body["total_events"] == sum(d["count"] for d in body["days"])
    asset_days = {
        d["date"]: next(b["count"] for b in d["by_domain"] if b["domain"] == "asset")
        for d in body["days"]
    }
    assert asset_days == {d["date"]: d["count"] for d in canonical["days"]}
    # Non-project domains are skipped when a project scope is requested.
    for domain in ("organization", "user", "project", "membership", "extension"):
        assert all(b["count"] == 0 for b in body["by_domain"] if b["domain"] == domain)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_calendar_days_page_bound_and_validation(client):
    _clear(client)
    project = _project(client, "Paged")
    base = utcnow().replace(hour=12, minute=0, second=0, microsecond=0)
    for i in range(3):
        _asset(client, project.id, now=base + timedelta(days=i))

    all_body = _board(client, days=365).json()
    assert all_body["total"] == 3
    paged = _board(client, days=1)
    assert paged.status_code == 200, paged.text
    assert len(paged.json()["days"]) == 1
    assert paged.json()["total"] == all_body["total"]
    assert paged.json()["total_events"] == all_body["total_events"]

    for params in (
        {"days": 0},
        {"days": 366},
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_calendar_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client, "Deterministic")
    base = utcnow().replace(hour=12, minute=0, second=0, microsecond=0)
    _asset(client, project.id, now=base)
    _job(client, project.id, now=base + timedelta(days=1))

    first = _board(client, days=365).json()
    second = _board(client, days=365).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
