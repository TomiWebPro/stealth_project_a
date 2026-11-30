"""Authoritative workspace season/minute directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_SEASONS = ("spring", "summer", "autumn", "winter")
_MINUTES = tuple(range(60))
_CELLS = tuple((season, minute) for season in _SEASONS for minute in _MINUTES)
_DOMAIN_SEASONS = {
    "spring": (3, 4, 5),
    "summer": (6, 7, 8),
    "autumn": (9, 10, 11),
    "winter": (12, 1, 2),
}
_DOMAIN_MONTH_SEASON = {
    month: season for season, months in _DOMAIN_SEASONS.items() for month in months
}
_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_KEYS = {"season_minutes", "total_records", "busiest_season_minute", "generated_at"}
_ENTRY_KEYS = {"domain", "by_season_minute", "peak_season_minute", "active_cells"}
_COUNT_KEYS = {"season", "minute", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/season-minutes", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Season Minute Directory Project", now=None):
    from app.schemas.auth import Project
    from app.storage.base import Collections

    now = now or utcnow()
    project = Project(
        id=uuid4(), org_id=uuid4(), name=name, description="A seeded project",
        created_by=uuid4(), created_at=now, updated_at=now,
    )
    _put(client, Collections.PROJECTS, project.id, project)
    return project


def _asset(client, project_id, *, now=None, name="Character sheet"):
    from app.schemas.asset import Asset, StorageRef
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(), project_id=project_id, type="image", name=name, status="ready",
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=now, updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset)
    return asset


def _job(client, project_id, *, now=None, status="succeeded"):
    from app.schemas.operation import Job
    from app.storage.base import Collections

    now = now or utcnow()
    job = Job(
        id=uuid4(), project_id=project_id, operation_id="text-to-image",
        schema_version="1.0.0", status=status, created_by=uuid4(), created_at=now,
    )
    _put(client, Collections.JOBS, job.id, job)
    return job


def _utc(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return stamp.replace(tzinfo=UTC) if stamp.tzinfo is None else stamp.astimezone(UTC)


def _season(stamp):
    return _DOMAIN_MONTH_SEASON[stamp.month]


def _at_minute(value, minute, *, days_ago=0):
    """An in-window UTC timestamp at ``minute`` of the hour, ``days_ago`` back."""
    stamp = value - timedelta(days=days_ago)
    return stamp.replace(minute=minute, second=0, microsecond=0)


def _stamp_for_season(value, season, minute):
    """An in-window timestamp at ``minute`` whose month falls in ``season``."""
    for days in range(0, 361):
        stamp = _at_minute(value, minute, days_ago=days)
        if _season(stamp) == season:
            return stamp
    raise AssertionError(f"no {season} stamp reachable within a year")  # pragma: no cover


def _cell(stamp):
    return (_season(stamp), stamp.minute)


def _canonical_cells(client, route, window, **params):
    """Return ``(cell buckets, active cell count)`` from a canonical feed."""
    response = client.get(f"{PREFIX}/{route}/feed", params={**params, "limit": 200})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * len(_CELLS)
    active: set[tuple[str, int]] = set()
    for item in response.json()["items"]:
        stamp = _utc(item["created_at"])
        if start <= stamp.date() <= anchor:
            cell = _cell(stamp)
            buckets[_CELLS.index(cell)] += 1
            active.add(cell)
    return buckets, len(active)


def _aggregate(season_minutes):
    scope = [0] * len(_CELLS)
    for entry in season_minutes:
        for cell in entry["by_season_minute"]:
            scope[_CELLS.index((cell["season"], cell["minute"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    season, minute = _CELLS[index]
    return {"season": season, "minute": minute, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["season_minutes"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_season_minute"] == _peak_cell(scope)


def test_workspace_season_minutes_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["season_minutes"]] == list(_DOMAINS)
    for entry in body["season_minutes"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["season"], cell["minute"]) for cell in entry["by_season_minute"]
        ] == list(_CELLS)
        assert len(entry["by_season_minute"]) == 240
        for cell in entry["by_season_minute"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_season_minute"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_season_minute"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_season_minutes_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for minute in (7, 17, 42):
        for _ in range(3):
            _asset(client, project.id, now=_stamp_for_season(now, "spring", minute))
        _asset(client, project.id, now=_stamp_for_season(now, "autumn", minute))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["season_minutes"]}
    assert [entry["domain"] for entry in body["season_minutes"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_season_minute"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 12
    assert asset["peak_season_minute"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_season_minute"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_season_minutes_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_minute(utcnow(), 12)
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    entries = {entry["domain"]: entry for entry in body["season_minutes"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_season_minute"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_season_minute"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_season_minutes_peak_prefers_spring_then_lowest_minute(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts across seasons: the spring cell must win regardless of minute.
    _asset(client, project.id, now=_stamp_for_season(now, "spring", 50))
    _asset(client, project.id, now=_stamp_for_season(now, "autumn", 5))
    # Two equal cells inside spring: the lower minute wins the tie.
    _asset(client, project.id, now=_stamp_for_season(now, "spring", 3))
    _asset(client, project.id, now=_stamp_for_season(now, "spring", 9))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["season_minutes"]}["asset"]
    assert asset["peak_season_minute"] == {"season": "spring", "minute": 3, "count": 1}
    _assert_whole_scope(body)


def test_workspace_season_minutes_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    stamp = _at_minute(now, 22)
    _asset(client, project.id, now=stamp)
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["season_minutes"]}["asset"]
    populated = [
        (cell["season"], cell["minute"])
        for cell in asset["by_season_minute"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()))]
    assert asset["active_cells"] == 1
    assert asset["peak_season_minute"] == {
        "season": populated[0][0], "minute": populated[0][1], "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_season_minutes_same_minute_across_seasons_are_distinct_cells(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_stamp_for_season(now, "spring", 7))
    _asset(client, project.id, now=_stamp_for_season(now, "autumn", 7))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["season_minutes"]}["asset"]
    populated = [
        (cell["season"], cell["minute"])
        for cell in asset["by_season_minute"]
        if cell["count"]
    ]
    assert set(populated) == {("spring", 7), ("autumn", 7)}
    assert asset["active_cells"] == 2
    _assert_whole_scope(body)


def test_workspace_season_minutes_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["season_minutes"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_season_minute"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_season_minute"])
            assert entry["peak_season_minute"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_season_minutes_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _at_minute(utcnow(), 12)
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id, window=1095)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 1095, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["season_minutes"]}
    assert [cell["count"] for cell in entries["asset"]["by_season_minute"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_season_minute"])
        assert entries[domain]["peak_season_minute"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_season_minutes_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=2))
    _asset(client, project.id, now=now - timedelta(days=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["season_minutes"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["season_minutes"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_season_minute"]) == 1
    assert sum(cell["count"] for cell in wide["by_season_minute"]) == 2


def test_workspace_season_minutes_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_season_minutes_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_minute(now, 27, days_ago=1))
    _job(client, project.id, now=_at_minute(now, 8))
    first = _board(client, window=1095).json()
    second = _board(client, window=1095).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
