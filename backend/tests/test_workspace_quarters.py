"""Authoritative workspace quarter-directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import date, timedelta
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
_QUARTERS = ("q1", "q2", "q3", "q4")
_KEYS = {"quarters", "total_records", "busiest_quarter", "generated_at"}
_ENTRY_KEYS = {"domain", "by_quarter", "peak_quarter", "active_quarters"}
_COUNT_KEYS = {"quarter", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/quarters", params=params)


def _aggregate(quarters):
    """Whole-scope quarter buckets summed across every emitted domain."""
    scope = [0] * 4
    for entry in quarters:
        for index, bucket in enumerate(entry["by_quarter"]):
            scope[index] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["quarters"])
    assert body["total_records"] == sum(scope)
    expected = (
        _QUARTERS[max(range(4), key=lambda i: (scope[i], -i))]
        if sum(scope) > 0
        else None
    )
    assert body["busiest_quarter"] == expected


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Quarter Directory Project", now=None):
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


def _canonical_quarters(client, route, window, **params):
    """Return ``(quarter buckets, active quarters)`` from a canonical calendar."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 4
    active: set[int] = set()
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        if day["count"] > 0 and start <= day_date <= anchor:
            buckets[(day_date.month - 1) // 3] += day["count"]
            active.add((day_date.month - 1) // 3)
    return buckets, len(active)


def test_workspace_quarters_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["quarters"]] == list(_DOMAINS)
    for entry in body["quarters"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["quarter"] for bucket in entry["by_quarter"]] == list(_QUARTERS)
        for bucket in entry["by_quarter"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_quarter"] is None
        assert entry["active_quarters"] == 0
    assert body["total_records"] == 0
    assert body["busiest_quarter"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_quarters_derives_counts_from_canonical_calendars(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Several assets per day so quarter buckets carry record counts, not just 1s.
    for days_ago in range(3):
        _asset(client, project.id, now=now - timedelta(days=days_ago))
        _asset(client, project.id, now=now - timedelta(days=days_ago))
    for days_ago in (100, 200):
        _asset(client, project.id, now=now - timedelta(days=days_ago))
    _asset(client, project.id, now=now - timedelta(days=400))

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["quarters"]}
    assert [entry["domain"] for entry in body["quarters"]] == list(_DOMAINS)

    buckets, active_quarters = _canonical_quarters(client, "assets", 365)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_quarter"]] == buckets
    assert asset["active_quarters"] == active_quarters
    assert sum(bucket["count"] for bucket in asset["by_quarter"]) == 8
    assert asset["peak_quarter"] == _QUARTERS[max(range(4), key=lambda i: (buckets[i], -i))]

    job_buckets, job_active = _canonical_quarters(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_quarter"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_quarters_peak_and_busiest_quarter_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Two dates 100 days apart are guaranteed to fall in different calendar
    # quarters; one record on each so their counts tie and canonical (Q1-first)
    # order wins.
    first = now - timedelta(days=100)
    second = now - timedelta(days=200)
    _asset(client, project.id, now=first)
    _asset(client, project.id, now=second)

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["quarters"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_quarter"]]
    assert sorted(buckets).count(1) == 2
    assert asset["active_quarters"] == 2
    expected = _QUARTERS[max(range(4), key=lambda i: (buckets[i], -i))]
    assert asset["peak_quarter"] == expected
    _assert_whole_scope(body)


def test_workspace_quarters_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_quarters = _canonical_quarters(client, "assets", 365)
    for entry in body["quarters"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_quarter"]] == buckets
            assert entry["active_quarters"] == active_quarters
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_quarter"])
            assert entry["peak_quarter"] is None
            assert entry["active_quarters"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_quarters_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=now - timedelta(days=100))
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now - timedelta(days=100))
    _asset(client, p2.id, now=now - timedelta(days=200))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_quarters = _canonical_quarters(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["quarters"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_quarter"]] == buckets
    assert entries["asset"]["active_quarters"] == active_quarters
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_quarter"])
        assert entries[domain]["peak_quarter"] is None
        assert entries[domain]["active_quarters"] == 0
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_quarters_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=8))
    _asset(client, project.id, now=now - timedelta(days=9))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["quarters"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=14).json()["quarters"]}["asset"]
    assert all(bucket["count"] == 0 for bucket in narrow["by_quarter"])
    assert narrow["active_quarters"] == 0
    assert narrow["peak_quarter"] is None
    assert sum(bucket["count"] for bucket in wide["by_quarter"]) == 2
    assert 1 <= wide["active_quarters"] <= 2


def test_workspace_quarters_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
        {"window": 0},
        {"window": 1096},
        {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_quarters_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=100))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
