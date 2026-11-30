"""Authoritative workspace day-of-month/minute directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_DOMAIN_TUPLE = (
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
_DAYS = tuple(f"d{day:02d}" for day in range(1, 32))
_MINUTES = tuple(range(60))
_CELLS = tuple((day, minute) for day in _DAYS for minute in _MINUTES)
_KEYS = {"day_minutes", "total_records", "busiest_day_minute", "generated_at"}
_ENTRY_KEYS = {"domain", "by_day_minute", "peak_day_minute", "active_cells"}
_COUNT_KEYS = {"day", "minute", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/month-day-minutes", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Month-Day-Minute Directory Project", now=None):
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
        id=uuid4(), project_id=project_id, operation_id="text-to-image",
        schema_version="1.0.0", status=status, created_by=uuid4(), created_at=now,
    )
    _put(client, Collections.JOBS, job.id, job)
    return job


def _utc(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return stamp.replace(tzinfo=UTC) if stamp.tzinfo is None else stamp.astimezone(UTC)


def _at_cell(reference, day, minute, *, window=1095):
    """An in-window UTC timestamp at the given day-of-month/minute cell."""
    anchor = reference.date()
    day_number = _DAYS.index(day) + 1
    for offset in range(window):
        candidate = anchor - timedelta(days=offset)
        if candidate.day == day_number:
            return datetime(
                candidate.year, candidate.month, candidate.day, 0, minute, 0, tzinfo=UTC
            )
    raise AssertionError(f"No in-window date for day-of-month {day}")  # pragma: no cover


def _cell(stamp):
    return (_DAYS[stamp.day - 1], stamp.minute)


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


def _aggregate(day_minutes):
    scope = [0] * len(_CELLS)
    for entry in day_minutes:
        for cell in entry["by_day_minute"]:
            scope[_CELLS.index((cell["day"], cell["minute"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    day, minute = _CELLS[index]
    return {"day": day, "minute": minute, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["day_minutes"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_day_minute"] == _peak_cell(scope)


def test_workspace_month_day_minutes_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["day_minutes"]] == list(_DOMAIN_TUPLE)
    for entry in body["day_minutes"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["day"], cell["minute"]) for cell in entry["by_day_minute"]
        ] == list(_CELLS)
        assert len(entry["by_day_minute"]) == 31 * 60
        for cell in entry["by_day_minute"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_day_minute"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_day_minute"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_month_day_minutes_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for day, minute in (("d01", 7), ("d31", 42), ("d15", 17)):
        for _ in range(3):
            _asset(client, project.id, now=_at_cell(now, day, minute))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["day_minutes"]}
    assert [entry["domain"] for entry in body["day_minutes"]] == list(_DOMAIN_TUPLE)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_day_minute"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 9
    assert asset["peak_day_minute"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_day_minute"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_month_day_minutes_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_cell(utcnow(), "d15", 12)
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client).json()
    entries = {entry["domain"]: entry for entry in body["day_minutes"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_day_minute"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_day_minute"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_month_day_minutes_peak_prefers_d01_then_lowest_minute(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts across days: the d01 cell must win regardless of minute.
    _asset(client, project.id, now=_at_cell(now, "d01", 50))
    _asset(client, project.id, now=_at_cell(now, "d31", 5))
    # Two equal cells inside d01: the lower minute wins the tie.
    _asset(client, project.id, now=_at_cell(now, "d01", 3))
    _asset(client, project.id, now=_at_cell(now, "d01", 9))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["day_minutes"]}["asset"]
    assert asset["peak_day_minute"] == {"day": "d01", "minute": 3, "count": 1}
    _assert_whole_scope(body)


def test_workspace_month_day_minutes_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    stamp = _at_cell(utcnow(), "d28", 22)
    _asset(client, project.id, now=stamp)
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["day_minutes"]}["asset"]
    populated = [
        (cell["day"], cell["minute"])
        for cell in asset["by_day_minute"]
        if cell["count"]
    ]
    assert populated == [_cell(stamp)]
    assert asset["active_cells"] == 1
    assert asset["peak_day_minute"] == {
        "day": populated[0][0], "minute": populated[0][1], "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_month_day_minutes_same_minute_across_days_are_distinct_cells(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_cell(now, "d01", 7))
    _asset(client, project.id, now=_at_cell(now, "d31", 7))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["day_minutes"]}["asset"]
    populated = [
        (cell["day"], cell["minute"])
        for cell in asset["by_day_minute"]
        if cell["count"]
    ]
    assert set(populated) == {("d01", 7), ("d31", 7)}
    assert asset["active_cells"] == 2
    _assert_whole_scope(body)


def test_workspace_month_day_minutes_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["day_minutes"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_day_minute"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_day_minute"])
            assert entry["peak_day_minute"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_month_day_minutes_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _at_cell(utcnow(), "d15", 12)
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id, window=1095)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 1095, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["day_minutes"]}
    assert [cell["count"] for cell in entries["asset"]["by_day_minute"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_day_minute"])
        assert entries[domain]["peak_day_minute"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_month_day_minutes_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=2))
    _asset(client, project.id, now=now - timedelta(days=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["day_minutes"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["day_minutes"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_day_minute"]) == 1
    assert sum(cell["count"] for cell in wide["by_day_minute"]) == 2


def test_workspace_month_day_minutes_validation_envelope(client):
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


def test_workspace_month_day_minutes_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_cell(now, "d02", 27, window=30))
    _job(client, project.id, now=_at_cell(now, "d28", 8, window=30))
    first = _board(client, window=1095).json()
    second = _board(client, window=1095).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
