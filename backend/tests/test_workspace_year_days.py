"""Authoritative workspace year-day directory endpoint tests (success + failure paths)."""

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
_DAYS = tuple(f"d{n:03d}" for n in range(1, 367))
_KEYS = {"days", "total_records", "busiest_day", "generated_at"}
_ENTRY_KEYS = {"domain", "by_day", "peak_day", "active_days"}
_COUNT_KEYS = {"day", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/year-days", params=params)


def _aggregate(days):
    """Whole-scope day buckets summed across every emitted domain."""
    scope = [0] * 366
    for entry in days:
        for index, bucket in enumerate(entry["by_day"]):
            scope[index] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["days"])
    assert body["total_records"] == sum(scope)
    expected = (
        _DAYS[max(range(366), key=lambda i: (scope[i], -i))]
        if sum(scope) > 0
        else None
    )
    assert body["busiest_day"] == expected


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Year-Day Directory Project", now=None):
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


def _canonical_days(client, route, window, **params):
    """Return ``(day-of-year buckets, active day count)`` from a canonical calendar."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 366
    active: set[int] = set()
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        if day["count"] > 0 and start <= day_date <= anchor:
            index = day_date.timetuple().tm_yday - 1
            buckets[index] += day["count"]
            active.add(index)
    return buckets, len(active)


def _one_year_earlier(now):
    """A datetime one calendar year earlier with the same day-of-year."""
    try:
        return now.replace(year=now.year - 1)
    except ValueError:  # Feb 29 -> Mar 1 of the previous (non-leap) year is d060
        return now.replace(year=now.year - 1, month=3, day=1)


def test_workspace_year_days_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["days"]] == list(_DOMAINS)
    for entry in body["days"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["day"] for bucket in entry["by_day"]] == list(_DAYS)
        for bucket in entry["by_day"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_day"] is None
        assert entry["active_days"] == 0
    assert body["total_records"] == 0
    assert body["busiest_day"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_year_days_derives_counts_from_canonical_calendars(client):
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
    entries = {entry["domain"]: entry for entry in body["days"]}
    assert [entry["domain"] for entry in body["days"]] == list(_DOMAINS)

    buckets, active_days = _canonical_days(client, "assets", 365)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_day"]] == buckets
    assert asset["active_days"] == active_days
    assert sum(bucket["count"] for bucket in asset["by_day"]) == 6
    assert asset["peak_day"] == _DAYS[max(range(366), key=lambda i: (buckets[i], -i))]

    job_buckets, job_active = _canonical_days(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_day"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_year_days_peak_and_busiest_day_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Two different days of the year with equal counts: the canonical d001-first
    # order wins the tie.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=now - timedelta(days=10))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["days"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_day"]]
    assert sorted(buckets).count(1) == 2
    assert asset["active_days"] == 2
    expected = _DAYS[max(range(366), key=lambda i: (buckets[i], -i))]
    assert asset["peak_day"] == expected
    _assert_whole_scope(body)


def test_workspace_year_days_same_day_across_years_aggregates(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # One year apart on the same calendar day: both records land in one bucket.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=_one_year_earlier(now))

    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["days"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_day"]]
    assert sum(buckets) == 2
    assert asset["active_days"] == 1
    expected_day = f"d{now.timetuple().tm_yday:03d}"
    assert asset["peak_day"] == expected_day
    assert buckets[_DAYS.index(expected_day)] == 2
    _assert_whole_scope(body)


def test_workspace_year_days_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_days = _canonical_days(client, "assets", 365)
    for entry in body["days"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_day"]] == buckets
            assert entry["active_days"] == active_days
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_day"])
            assert entry["peak_day"] is None
            assert entry["active_days"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_year_days_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=now - timedelta(days=10))
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now - timedelta(days=20))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_days = _canonical_days(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["days"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_day"]] == buckets
    assert entries["asset"]["active_days"] == active_days
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_day"])
        assert entries[domain]["peak_day"] is None
        assert entries[domain]["active_days"] == 0
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_year_days_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=8))
    _asset(client, project.id, now=now - timedelta(days=9))
    _asset(client, project.id, now=now - timedelta(days=400))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["days"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=14).json()["days"]}["asset"]
    assert all(bucket["count"] == 0 for bucket in narrow["by_day"])
    assert narrow["active_days"] == 0
    assert narrow["peak_day"] is None
    assert sum(bucket["count"] for bucket in wide["by_day"]) == 2
    assert wide["active_days"] == 2

    # The ~13-month-old record only appears once the window reaches back to it.
    short = {e["domain"]: e for e in _board(client, window=365).json()["days"]}["asset"]
    long = {e["domain"]: e for e in _board(client, window=1095).json()["days"]}["asset"]
    assert sum(bucket["count"] for bucket in short["by_day"]) == 2
    assert sum(bucket["count"] for bucket in long["by_day"]) == 3


def test_workspace_year_days_validation_envelope(client):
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


def test_workspace_year_days_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=10))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
