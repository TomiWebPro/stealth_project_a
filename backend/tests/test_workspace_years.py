"""Authoritative workspace year-directory endpoint tests (success + failure paths)."""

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
_YEARS = ("y0", "y1", "y2", "y3")
_KEYS = {"years", "total_records", "busiest_year", "generated_at"}
_ENTRY_KEYS = {"domain", "by_year", "peak_year", "active_years"}
_COUNT_KEYS = {"year", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/years", params=params)


def _aggregate(years):
    """Whole-scope year buckets summed across every emitted domain."""
    scope = [0] * 4
    for entry in years:
        for index, bucket in enumerate(entry["by_year"]):
            scope[index] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["years"])
    assert body["total_records"] == sum(scope)
    expected = (
        _YEARS[max(range(4), key=lambda i: (scope[i], -i))]
        if sum(scope) > 0
        else None
    )
    assert body["busiest_year"] == expected


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Year Directory Project", now=None):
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


def _canonical_years(client, route, window, **params):
    """Return ``(year buckets, active years)`` from a canonical calendar."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 4
    active: set[int] = set()
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        index = anchor.year - day_date.year
        if day["count"] > 0 and start <= day_date <= anchor and 0 <= index < 4:
            buckets[index] += day["count"]
            active.add(index)
    return buckets, len(active)


def test_workspace_years_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["years"]] == list(_DOMAINS)
    for entry in body["years"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["year"] for bucket in entry["by_year"]] == list(_YEARS)
        for bucket in entry["by_year"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_year"] is None
        assert entry["active_years"] == 0
    assert body["total_records"] == 0
    assert body["busiest_year"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_years_derives_counts_from_canonical_calendars(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Several assets per day so year buckets carry record counts, not just 1s.
    for days_ago in range(3):
        _asset(client, project.id, now=now - timedelta(days=days_ago))
        _asset(client, project.id, now=now - timedelta(days=days_ago))
    # 400/800 days ago fall into earlier calendar years but stay within a
    # 1095-day window; 1400 days ago is outside that window entirely.
    _asset(client, project.id, now=now - timedelta(days=400))
    _asset(client, project.id, now=now - timedelta(days=800))
    _asset(client, project.id, now=now - timedelta(days=1400))

    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["years"]}
    assert [entry["domain"] for entry in body["years"]] == list(_DOMAINS)

    buckets, active_years = _canonical_years(client, "assets", 1095)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_year"]] == buckets
    assert asset["active_years"] == active_years
    assert sum(bucket["count"] for bucket in asset["by_year"]) == 8
    assert asset["peak_year"] == _YEARS[max(range(4), key=lambda i: (buckets[i], -i))]

    job_buckets, job_active = _canonical_years(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_year"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_years_peak_and_busiest_year_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # One record this year and one two years ago: equal counts, so canonical
    # (y0-first) order wins the tie.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=now - timedelta(days=800))

    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["years"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_year"]]
    assert sorted(buckets).count(1) == 2
    assert asset["active_years"] == 2
    expected = _YEARS[max(range(4), key=lambda i: (buckets[i], -i))]
    assert asset["peak_year"] == expected
    _assert_whole_scope(body)


def test_workspace_years_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_years = _canonical_years(client, "assets", 365)
    for entry in body["years"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_year"]] == buckets
            assert entry["active_years"] == active_years
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_year"])
            assert entry["peak_year"] is None
            assert entry["active_years"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_years_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=now - timedelta(days=800))
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now - timedelta(days=800))
    _asset(client, p2.id, now=now - timedelta(days=400))

    scoped = _board(client, project_id=p1.id, window=1095)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_years = _canonical_years(client, "assets", 1095, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["years"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_year"]] == buckets
    assert entries["asset"]["active_years"] == active_years
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_year"])
        assert entries[domain]["peak_year"] is None
        assert entries[domain]["active_years"] == 0
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_years_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=8))
    _asset(client, project.id, now=now - timedelta(days=9))
    _asset(client, project.id, now=now - timedelta(days=800))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["years"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=14).json()["years"]}["asset"]
    assert all(bucket["count"] == 0 for bucket in narrow["by_year"])
    assert narrow["active_years"] == 0
    assert narrow["peak_year"] is None
    assert sum(bucket["count"] for bucket in wide["by_year"]) == 2
    assert wide["active_years"] == 1

    # The ~2-year-old record only appears once the window reaches back to it.
    short = {e["domain"]: e for e in _board(client, window=365).json()["years"]}["asset"]
    long = {e["domain"]: e for e in _board(client, window=1095).json()["years"]}["asset"]
    assert sum(bucket["count"] for bucket in short["by_year"]) == 2
    assert short["active_years"] == 1
    assert sum(bucket["count"] for bucket in long["by_year"]) == 3
    assert long["active_years"] == 2


def test_workspace_years_validation_envelope(client):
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


def test_workspace_years_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=800))

    first = _board(client, window=1095).json()
    second = _board(client, window=1095).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
