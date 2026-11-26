"""Authoritative workspace season directory endpoint tests (success + failure paths)."""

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
_SEASONS = ("spring", "summer", "autumn", "winter")
_KEYS = {"seasons", "total_records", "busiest_season", "generated_at"}
_ENTRY_KEYS = {"domain", "by_season", "peak_season", "active_seasons"}
_COUNT_KEYS = {"season", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _season_of(month):
    return ((month - 3) % 12) // 3


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/seasons", params=params)


def _aggregate(seasons):
    """Whole-scope season buckets summed across every emitted domain."""
    scope = [0] * 4
    for entry in seasons:
        for index, bucket in enumerate(entry["by_season"]):
            scope[index] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["seasons"])
    assert body["total_records"] == sum(scope)
    expected = (
        _SEASONS[max(range(4), key=lambda i: (scope[i], -i))]
        if sum(scope) > 0
        else None
    )
    assert body["busiest_season"] == expected


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Season Directory Project", now=None):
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


def _canonical_seasons(client, route, window, **params):
    """Return ``(season buckets, active season count)`` from a canonical calendar."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 4
    active: set[int] = set()
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        if day["count"] > 0 and start <= day_date <= anchor:
            index = _season_of(day_date.month)
            buckets[index] += day["count"]
            active.add(index)
    return buckets, len(active)


def _past_day(reference, season=None, *, other_than_month=None, day=10):
    """A midday UTC timestamp, strictly in the past and inside the 365-day window.

    Optionally constrained to a season and/or to a month other than the given one,
    so seeded records land in a distinct bucket while staying within the window.
    """
    months = [
        month
        for month in range(1, 13)
        if (season is None or _season_of(month) == season)
        and month != other_than_month
    ]
    candidates = [
        datetime(year, month, day, 12, tzinfo=UTC)
        for year in (reference.year - 1, reference.year)
        for month in months
    ]
    past = [
        candidate
        for candidate in candidates
        if candidate < reference and (reference - candidate).days <= 364
    ]
    assert past, (reference, season, other_than_month)
    return max(past)  # nearest in-window past occurrence


def _other_season_day(reference, day=10):
    """A midday UTC timestamp in a season different from the reference's own."""
    return _past_day(reference, season=(_season_of(reference.month) + 1) % 4, day=day)


def _same_season_other_month(reference, day=10):
    """A midday UTC timestamp in a different month of the reference's season."""
    return _past_day(
        reference,
        season=_season_of(reference.month),
        other_than_month=reference.month,
        day=day,
    )


def test_workspace_seasons_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["seasons"]] == list(_DOMAINS)
    for entry in body["seasons"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["season"] for bucket in entry["by_season"]] == list(_SEASONS)
        for bucket in entry["by_season"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_season"] is None
        assert entry["active_seasons"] == 0
    assert body["total_records"] == 0
    assert body["busiest_season"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_seasons_derives_counts_from_canonical_calendars(client):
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
    entries = {entry["domain"]: entry for entry in body["seasons"]}
    assert [entry["domain"] for entry in body["seasons"]] == list(_DOMAINS)

    buckets, active_seasons = _canonical_seasons(client, "assets", 365)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_season"]] == buckets
    assert asset["active_seasons"] == active_seasons
    assert sum(bucket["count"] for bucket in asset["by_season"]) == 6
    assert asset["peak_season"] == _SEASONS[max(range(4), key=lambda i: (buckets[i], -i))]

    job_buckets, job_active = _canonical_seasons(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_season"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_seasons_peak_and_busiest_season_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # One record in each of two seasons with equal counts: the earlier season in
    # canonical spring/summer/autumn/winter order wins the tie.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=_other_season_day(now))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["seasons"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_season"]]
    assert sum(buckets) == 2
    assert asset["active_seasons"] == 2
    # Equal counts: the earlier season in canonical order wins the tie.
    assert asset["peak_season"] == _SEASONS[
        min(i for i, count in enumerate(buckets) if count == max(buckets))
    ]
    _assert_whole_scope(body)


def test_workspace_seasons_distinct_months_same_season_aggregates(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Two distinct months within the same season land in one bucket.
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=_same_season_other_month(now))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["seasons"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_season"]]
    assert sum(buckets) == 2
    assert asset["active_seasons"] == 1
    assert buckets.count(2) == 1
    assert asset["peak_season"] in _SEASONS
    _assert_whole_scope(body)


def test_workspace_seasons_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_seasons = _canonical_seasons(client, "assets", 365)
    for entry in body["seasons"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_season"]] == buckets
            assert entry["active_seasons"] == active_seasons
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_season"])
            assert entry["peak_season"] is None
            assert entry["active_seasons"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_seasons_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=_other_season_day(now))
    _asset(client, p2.id, now=now)

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_seasons = _canonical_seasons(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["seasons"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_season"]] == buckets
    assert entries["asset"]["active_seasons"] == active_seasons
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_season"])
        assert entries[domain]["peak_season"] is None
        assert entries[domain]["active_seasons"] == 0
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_seasons_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    # The ~13-month-old record only appears once the window reaches back to it.
    _asset(client, project.id, now=now - timedelta(days=400))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["seasons"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=1095).json()["seasons"]}["asset"]
    assert sum(bucket["count"] for bucket in narrow["by_season"]) == 1
    assert sum(bucket["count"] for bucket in wide["by_season"]) == 2


def test_workspace_seasons_validation_envelope(client):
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


def test_workspace_seasons_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=_other_season_day(now))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
