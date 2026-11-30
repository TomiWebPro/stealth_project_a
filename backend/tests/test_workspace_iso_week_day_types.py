"""Authoritative workspace ISO-week/day-type directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_WEEKS = tuple(f"w{n:02d}" for n in range(1, 54))
_DAY_TYPES = ("weekday", "weekend")
_CELLS = tuple((week, day_type) for week in _WEEKS for day_type in _DAY_TYPES)
_KEYS = {"week_day_types", "total_records", "busiest_week_day_type", "generated_at"}
_ENTRY_KEYS = {"domain", "by_week_day_type", "peak_week_day_type", "active_cells"}
_COUNT_KEYS = {"week", "day_type", "count"}
_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/iso-week-day-types", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="ISO Week Day Type Directory Project", now=None):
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


def _week(stamp):
    return f"w{stamp.isocalendar().week:02d}"


def _day_type(stamp):
    return "weekend" if stamp.weekday() >= 5 else "weekday"


def _cell(stamp):
    return (_week(stamp), _day_type(stamp))


def _stamp_for_week_day_type(value, week, day_type):
    """An in-window UTC timestamp at noon whose ISO week and day type match."""
    for days in range(0, 1096):
        stamp = (value - timedelta(days=days)).replace(
            hour=12, minute=0, second=0, microsecond=0
        )
        if _cell(stamp) == (week, day_type):
            return stamp
    raise AssertionError(f"no {week}/{day_type} stamp reachable within a year")  # pragma: no cover


def _at_noon(value, *, days_ago=0):
    """An in-window UTC timestamp at noon, ``days_ago`` back."""
    return (value - timedelta(days=days_ago)).replace(
        hour=12, minute=0, second=0, microsecond=0
    )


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


def _aggregate(week_day_types):
    scope = [0] * len(_CELLS)
    for entry in week_day_types:
        for cell in entry["by_week_day_type"]:
            scope[_CELLS.index((cell["week"], cell["day_type"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    week, day_type = _CELLS[index]
    return {"week": week, "day_type": day_type, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["week_day_types"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_week_day_type"] == _peak_cell(scope)


def test_workspace_iso_week_day_types_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["week_day_types"]] == list(_DOMAINS)
    for entry in body["week_day_types"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["week"], cell["day_type"]) for cell in entry["by_week_day_type"]
        ] == list(_CELLS)
        assert len(entry["by_week_day_type"]) == 53 * 2
        for cell in entry["by_week_day_type"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_week_day_type"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_week_day_type"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_day_types_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for week, day_type, count in (
        ("w05", "weekday", 3), ("w05", "weekend", 2),
        ("w30", "weekday", 3), ("w30", "weekend", 1),
    ):
        stamp = _stamp_for_week_day_type(now, week, day_type)
        for _ in range(count):
            _asset(client, project.id, now=stamp)
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["week_day_types"]}
    assert [entry["domain"] for entry in body["week_day_types"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_week_day_type"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 9
    assert buckets[_CELLS.index(("w05", "weekday"))] == 3
    assert buckets[_CELLS.index(("w05", "weekend"))] == 2
    assert asset["peak_week_day_type"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_week_day_type"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_day_types_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    entries = {entry["domain"]: entry for entry in body["week_day_types"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_week_day_type"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_week_day_type"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_iso_week_day_types_peak_prefers_w01_then_weekday(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts across cells: the w01 cell must win regardless of day type.
    _asset(client, project.id, now=_stamp_for_week_day_type(now, "w01", "weekend"))
    _asset(client, project.id, now=_stamp_for_week_day_type(now, "w30", "weekday"))
    # Two equal cells inside w01: weekday wins the tie over weekend.
    _asset(client, project.id, now=_stamp_for_week_day_type(now, "w01", "weekday"))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["week_day_types"]}["asset"]
    assert asset["peak_week_day_type"] == {
        "week": "w01", "day_type": "weekday", "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_iso_week_day_types_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["week_day_types"]}["asset"]
    populated = [
        (cell["week"], cell["day_type"])
        for cell in asset["by_week_day_type"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()))]
    assert asset["active_cells"] == 1
    assert asset["peak_week_day_type"] == {
        "week": populated[0][0], "day_type": populated[0][1], "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_iso_week_day_types_same_week_weekday_and_weekend_are_distinct(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_stamp_for_week_day_type(now, "w05", "weekday"))
    _asset(client, project.id, now=_stamp_for_week_day_type(now, "w05", "weekend"))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["week_day_types"]}["asset"]
    populated = [
        (cell["week"], cell["day_type"])
        for cell in asset["by_week_day_type"]
        if cell["count"]
    ]
    assert set(populated) == {("w05", "weekday"), ("w05", "weekend")}
    assert asset["active_cells"] == 2
    _assert_whole_scope(body)


def test_workspace_iso_week_day_types_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["week_day_types"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_week_day_type"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_week_day_type"])
            assert entry["peak_week_day_type"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_day_types_project_scope_and_unknown_project(client):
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
    entries = {entry["domain"]: entry for entry in body["week_day_types"]}
    assert [cell["count"] for cell in entries["asset"]["by_week_day_type"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_week_day_type"])
        assert entries[domain]["peak_week_day_type"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_iso_week_day_types_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_noon(now, days_ago=2))
    _asset(client, project.id, now=_at_noon(now, days_ago=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["week_day_types"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["week_day_types"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_week_day_type"]) == 1
    assert sum(cell["count"] for cell in wide["by_week_day_type"]) == 2


def test_workspace_iso_week_day_types_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_iso_week_day_types_is_deterministic_across_calls(client):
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
