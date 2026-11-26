"""Authoritative workspace week directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta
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
_WEEKS = tuple(f"w{n:02d}" for n in range(1, 54))
_KEYS = {"weeks", "total_records", "busiest_week", "generated_at"}
_ENTRY_KEYS = {"domain", "by_week", "peak_week", "active_weeks"}
_COUNT_KEYS = {"week", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/weeks", params=params)


def _aggregate(weeks):
    """Whole-scope week buckets summed across every emitted domain."""
    scope = [0] * 53
    for entry in weeks:
        for index, bucket in enumerate(entry["by_week"]):
            scope[index] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["weeks"])
    assert body["total_records"] == sum(scope)
    expected = (
        _WEEKS[max(range(53), key=lambda i: (scope[i], -i))]
        if sum(scope) > 0
        else None
    )
    assert body["busiest_week"] == expected


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Week Directory Project", now=None):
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


def _canonical_weeks(client, route, window, **params):
    """Return ``(ISO week buckets, active week count)`` from a canonical calendar."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 53
    active: set[int] = set()
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        if day["count"] > 0 and start <= day_date <= anchor:
            index = day_date.isocalendar().week - 1
            buckets[index] += day["count"]
            active.add(index)
    return buckets, len(active)


def _in_iso_week(year, week):
    """A midday UTC timestamp on the Monday of a chosen ISO week/year."""
    monday = date.fromisocalendar(year, week, 1)
    return datetime.combine(monday, time(hour=12, tzinfo=UTC))


def test_workspace_weeks_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["weeks"]] == list(_DOMAINS)
    for entry in body["weeks"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["week"] for bucket in entry["by_week"]] == list(_WEEKS)
        for bucket in entry["by_week"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_week"] is None
        assert entry["active_weeks"] == 0
    assert body["total_records"] == 0
    assert body["busiest_week"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_weeks_derives_counts_from_canonical_calendars(client):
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
    entries = {entry["domain"]: entry for entry in body["weeks"]}
    assert [entry["domain"] for entry in body["weeks"]] == list(_DOMAINS)

    buckets, active_weeks = _canonical_weeks(client, "assets", 365)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_week"]] == buckets
    assert asset["active_weeks"] == active_weeks
    assert sum(bucket["count"] for bucket in asset["by_week"]) == 6
    assert asset["peak_week"] == _WEEKS[max(range(53), key=lambda i: (buckets[i], -i))]

    job_buckets, job_active = _canonical_weeks(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_week"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_weeks_peak_and_busiest_week_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Two different ISO weeks with equal counts: the canonical w01-first order
    # wins the tie.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=now - timedelta(days=21))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["weeks"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_week"]]
    assert sorted(buckets).count(1) == 2
    assert asset["active_weeks"] == 2
    expected = _WEEKS[max(range(53), key=lambda i: (buckets[i], -i))]
    assert asset["peak_week"] == expected
    _assert_whole_scope(body)


def test_workspace_weeks_same_iso_week_across_years_aggregates(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # One year apart in the same ISO week number: both records land in one bucket.
    week = 20  # present in every year (52/53-week years alike)
    _asset(client, project.id, now=_in_iso_week(now.year, week))
    _asset(client, project.id, now=_in_iso_week(now.year - 1, week))

    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["weeks"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_week"]]
    assert sum(buckets) == 2
    assert asset["active_weeks"] == 1
    expected_week = f"w{week:02d}"
    assert asset["peak_week"] == expected_week
    assert buckets[_WEEKS.index(expected_week)] == 2
    _assert_whole_scope(body)


def test_workspace_weeks_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_weeks = _canonical_weeks(client, "assets", 365)
    for entry in body["weeks"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_week"]] == buckets
            assert entry["active_weeks"] == active_weeks
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_week"])
            assert entry["peak_week"] is None
            assert entry["active_weeks"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_weeks_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=now - timedelta(days=21))
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now - timedelta(days=28))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_weeks = _canonical_weeks(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["weeks"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_week"]] == buckets
    assert entries["asset"]["active_weeks"] == active_weeks
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_week"])
        assert entries[domain]["peak_week"] is None
        assert entries[domain]["active_weeks"] == 0
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_weeks_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Seven days apart so the two records land in distinct ISO weeks.
    _asset(client, project.id, now=now - timedelta(days=8))
    _asset(client, project.id, now=now - timedelta(days=15))
    _asset(client, project.id, now=now - timedelta(days=400))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["weeks"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=16).json()["weeks"]}["asset"]
    assert all(bucket["count"] == 0 for bucket in narrow["by_week"])
    assert narrow["active_weeks"] == 0
    assert narrow["peak_week"] is None
    assert sum(bucket["count"] for bucket in wide["by_week"]) == 2
    assert wide["active_weeks"] == 2

    # The ~13-month-old record only appears once the window reaches back to it.
    short = {e["domain"]: e for e in _board(client, window=365).json()["weeks"]}["asset"]
    long = {e["domain"]: e for e in _board(client, window=1095).json()["weeks"]}["asset"]
    assert sum(bucket["count"] for bucket in short["by_week"]) == 2
    assert sum(bucket["count"] for bucket in long["by_week"]) == 3


def test_workspace_weeks_validation_envelope(client):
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


def test_workspace_weeks_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=21))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
