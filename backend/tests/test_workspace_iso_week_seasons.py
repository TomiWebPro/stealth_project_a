"""Authoritative workspace ISO-week/season directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_WEEKS = tuple(f"w{n:02d}" for n in range(1, 54))
_SEASONS = ("spring", "summer", "autumn", "winter")
_MONTH_SEASON = {
    3: "spring", 4: "spring", 5: "spring",
    6: "summer", 7: "summer", 8: "summer",
    9: "autumn", 10: "autumn", 11: "autumn",
    12: "winter", 1: "winter", 2: "winter",
}
_CELLS = tuple((week, season) for week in _WEEKS for season in _SEASONS)
_KEYS = {
    "iso_week_seasons",
    "total_records",
    "busiest_iso_week_season",
    "generated_at",
}
_ENTRY_KEYS = {
    "domain",
    "by_iso_week_season",
    "peak_iso_week_season",
    "active_cells",
}
_COUNT_KEYS = {"iso_week", "season", "count"}
_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/iso-week-seasons", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="ISO Week Season Directory Project", now=None):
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


def _iso_week(stamp):
    return f"w{stamp.isocalendar().week:02d}"


def _season(stamp):
    return _MONTH_SEASON[stamp.month]


def _cell(stamp):
    return (_iso_week(stamp), _season(stamp))


def _at_noon(value, *, days_ago=0):
    """An in-window UTC timestamp at noon, ``days_ago`` back."""
    return (value - timedelta(days=days_ago)).replace(
        hour=12, minute=0, second=0, microsecond=0
    )


def _season_starts(now, count=4):
    """Noon on the 1st of the last ``count`` meteorological-season start months."""
    year, month = now.year, ((now.month - 1) // 3) * 3 + 1
    starts = []
    for _ in range(count):
        starts.append(
            now.replace(
                year=year, month=month, day=1, hour=12, minute=0, second=0,
                microsecond=0,
            )
        )
        month -= 3
        if month <= 0:
            month += 12
            year -= 1
    return starts


def _canonical_cells(client, route, window, **params):
    """Return ``(cell buckets, active cell count)`` from a canonical feed."""
    response = client.get(f"{PREFIX}/{route}/feed", params={**params, "limit": 200})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * len(_CELLS)
    active: set[tuple[str, str]] = set()
    for item in response.json()["items"]:
        stamp = _utc(item["created_at"])
        if start <= stamp.date() <= anchor:
            cell = _cell(stamp)
            buckets[_CELLS.index(cell)] += 1
            active.add(cell)
    return buckets, len(active)


def _aggregate(iso_week_seasons):
    scope = [0] * len(_CELLS)
    for entry in iso_week_seasons:
        for cell in entry["by_iso_week_season"]:
            scope[_CELLS.index((cell["iso_week"], cell["season"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    week, season = _CELLS[index]
    return {"iso_week": week, "season": season, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["iso_week_seasons"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_iso_week_season"] == _peak_cell(scope)


def test_workspace_iso_week_seasons_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["iso_week_seasons"]] == list(_DOMAINS)
    for entry in body["iso_week_seasons"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["iso_week"], cell["season"])
            for cell in entry["by_iso_week_season"]
        ] == list(_CELLS)
        assert len(entry["by_iso_week_season"]) == 53 * 4
        for cell in entry["by_iso_week_season"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_iso_week_season"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_iso_week_season"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_seasons_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    for days_ago in (0, 1, 1, 40):
        _asset(client, project.id, now=_at_noon(utcnow(), days_ago=days_ago))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["iso_week_seasons"]}
    assert [entry["domain"] for entry in body["iso_week_seasons"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_iso_week_season"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 4
    assert asset["peak_iso_week_season"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_iso_week_season"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_seasons_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    entries = {entry["domain"]: entry for entry in body["iso_week_seasons"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_iso_week_season"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_iso_week_season"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_iso_week_seasons_peak_uses_lowest_cell_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in two distinct cells: the earlier cell in declaration order
    # (w01 first, then spring first) must win the tie.
    stamps = (_at_noon(now, days_ago=0), _at_noon(now, days_ago=200))
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_seasons"]
    }["asset"]
    scope = [cell["count"] for cell in asset["by_iso_week_season"]]
    assert asset["peak_iso_week_season"] == _peak_cell(scope)
    assert asset["active_cells"] == len({_cell(stamp) for stamp in stamps})
    _assert_whole_scope(body)


def test_workspace_iso_week_seasons_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    body = _board(client).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_seasons"]
    }["asset"]
    populated = [
        (cell["iso_week"], cell["season"])
        for cell in asset["by_iso_week_season"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()))]
    assert asset["active_cells"] == 1
    assert asset["peak_iso_week_season"] == {
        "iso_week": populated[0][0], "season": populated[0][1], "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_iso_week_seasons_distinct_season_buckets(client):
    _clear(client)
    project = _project(client)
    stamps = _season_starts(utcnow())
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_seasons"]
    }["asset"]
    populated = [
        (cell["iso_week"], cell["season"], cell["count"])
        for cell in asset["by_iso_week_season"]
        if cell["count"]
    ]
    assert len(populated) == 4
    assert {cell[1] for cell in populated} == set(_SEASONS)
    assert asset["active_cells"] == 4
    _assert_whole_scope(body)


def test_workspace_iso_week_seasons_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["iso_week_seasons"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_iso_week_season"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_iso_week_season"])
            assert entry["peak_iso_week_season"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_seasons_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _at_noon(utcnow())
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id, window=1095)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 1095, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["iso_week_seasons"]}
    assert [cell["count"] for cell in entries["asset"]["by_iso_week_season"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_iso_week_season"])
        assert entries[domain]["peak_iso_week_season"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_iso_week_seasons_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_noon(now, days_ago=2))
    _asset(client, project.id, now=_at_noon(now, days_ago=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["iso_week_seasons"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["iso_week_seasons"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_iso_week_season"]) == 1
    assert sum(cell["count"] for cell in wide["by_iso_week_season"]) == 2


def test_workspace_iso_week_seasons_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_iso_week_seasons_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_noon(now, days_ago=1))
    _job(client, project.id, now=_at_noon(now))
    first = _board(client, window=1095).json()
    second = _board(client, window=1095).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
