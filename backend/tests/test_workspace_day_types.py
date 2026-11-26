"""Authoritative workspace day-type directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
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
_DAY_TYPES = ("weekday", "weekend")
_KEYS = {"day_types", "total_records", "busiest_day_type", "generated_at"}
_ENTRY_KEYS = {"domain", "by_day_type", "peak_day_type", "active_day_types"}
_COUNT_KEYS = {"day_type", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _is_weekend(day_date):
    return day_date.weekday() >= 5


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/day-types", params=params)


def _aggregate(day_types):
    """Whole-scope day-type buckets summed across every emitted domain."""
    scope = [0] * 2
    for entry in day_types:
        for index, bucket in enumerate(entry["by_day_type"]):
            scope[index] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["day_types"])
    assert body["total_records"] == sum(scope)
    expected = (
        _DAY_TYPES[max(range(2), key=lambda i: (scope[i], -i))]
        if sum(scope) > 0
        else None
    )
    assert body["busiest_day_type"] == expected


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Day-Type Directory Project", now=None):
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


def _canonical_day_types(client, route, window, **params):
    """Return ``(day-type buckets, active day-type count)`` from a canonical calendar."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 2
    active: set[int] = set()
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        if day["count"] > 0 and start <= day_date <= anchor:
            index = 1 if _is_weekend(day_date) else 0
            buckets[index] += day["count"]
            active.add(index)
    return buckets, len(active)


def _past_day_type(reference, *, weekend, day=10):
    """A midday UTC timestamp of the requested type in the past, in-window."""
    for offset in range(1, 365):
        candidate = reference.date() - timedelta(days=offset)
        if _is_weekend(candidate) != weekend:
            continue
        stamp = datetime(candidate.year, candidate.month, candidate.day, day, tzinfo=UTC)
        if stamp < reference:
            return stamp
    raise AssertionError("no in-window day of the requested type found")


def _other_type_day(reference):
    """A midday UTC timestamp of the opposite day type from the reference."""
    return _past_day_type(reference, weekend=not _is_weekend(reference.date()))


def _same_type_other_day(reference):
    """A midday UTC timestamp of the same day type as the reference, earlier."""
    return _past_day_type(reference, weekend=_is_weekend(reference.date()))


def test_workspace_day_types_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["day_types"]] == list(_DOMAINS)
    for entry in body["day_types"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["day_type"] for bucket in entry["by_day_type"]] == list(_DAY_TYPES)
        for bucket in entry["by_day_type"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_day_type"] is None
        assert entry["active_day_types"] == 0
    assert body["total_records"] == 0
    assert body["busiest_day_type"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_day_types_derives_counts_from_canonical_calendars(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Several assets per day so the buckets carry record counts, not just 1s.
    for days_ago in range(3):
        _asset(client, project.id, now=now - timedelta(days=days_ago))
        _asset(client, project.id, now=now - timedelta(days=days_ago))

    response = _board(client, window=365)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["day_types"]}
    assert [entry["domain"] for entry in body["day_types"]] == list(_DOMAINS)

    buckets, active_types = _canonical_day_types(client, "assets", 365)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_day_type"]] == buckets
    assert asset["active_day_types"] == active_types
    assert sum(bucket["count"] for bucket in asset["by_day_type"]) == 6
    assert asset["peak_day_type"] == _DAY_TYPES[max(range(2), key=lambda i: (buckets[i], -i))]

    job_buckets, job_active = _canonical_day_types(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_day_type"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_day_types_peak_and_busiest_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # One record on each day type with equal counts: weekday wins the tie in
    # canonical weekday/weekend order.
    if _is_weekend(now.date()):
        _asset(client, project.id, now=_past_day_type(now, weekend=False))
        _asset(client, project.id, now=now)
    else:
        _asset(client, project.id, now=now)
        _asset(client, project.id, now=_past_day_type(now, weekend=True))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["day_types"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_day_type"]]
    assert sum(buckets) == 2
    assert asset["active_day_types"] == 2
    assert asset["peak_day_type"] == _DAY_TYPES[
        min(i for i, count in enumerate(buckets) if count == max(buckets))
    ]
    _assert_whole_scope(body)


def test_workspace_day_types_distinct_days_same_type_aggregates(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Two distinct days of the same type land in one bucket.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=_same_type_other_day(now))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["day_types"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_day_type"]]
    assert sum(buckets) == 2
    assert asset["active_day_types"] == 1
    assert buckets.count(2) == 1
    assert asset["peak_day_type"] in _DAY_TYPES
    _assert_whole_scope(body)


def test_workspace_day_types_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_types = _canonical_day_types(client, "assets", 365)
    for entry in body["day_types"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_day_type"]] == buckets
            assert entry["active_day_types"] == active_types
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_day_type"])
            assert entry["peak_day_type"] is None
            assert entry["active_day_types"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_day_types_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=_other_type_day(now))
    _asset(client, p2.id, now=now)

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_types = _canonical_day_types(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["day_types"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_day_type"]] == buckets
    assert entries["asset"]["active_day_types"] == active_types
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_day_type"])
        assert entries[domain]["peak_day_type"] is None
        assert entries[domain]["active_day_types"] == 0
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_day_types_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    # The ~13-month-old record only appears once the window reaches back to it.
    _asset(client, project.id, now=now - timedelta(days=400))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["day_types"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=1095).json()["day_types"]}["asset"]
    assert sum(bucket["count"] for bucket in narrow["by_day_type"]) == 1
    assert sum(bucket["count"] for bucket in wide["by_day_type"]) == 2


def test_workspace_day_types_validation_envelope(client):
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


def test_workspace_day_types_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=_other_type_day(now))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
