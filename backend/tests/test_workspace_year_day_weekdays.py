"""Authoritative workspace day-of-year/weekday directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_DAYS = tuple(f"d{day:03d}" for day in range(1, 367))
_WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
_CELLS = tuple((day, weekday) for day in _DAYS for weekday in _WEEKDAYS)
_CELL_INDEX = {cell: index for index, cell in enumerate(_CELLS)}
_KEYS = {"year_day_weekdays", "total_records", "busiest_year_day_weekday", "generated_at"}
_ENTRY_KEYS = {"domain", "by_year_day_weekday", "peak_year_day_weekday", "active_cells"}
_COUNT_KEYS = {"day", "weekday", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/year-day-weekdays", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Year-Day-Weekday Directory Project", now=None):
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


def _noon(reference, days_ago):
    """An unambiguous UTC noon timestamp ``days_ago`` before ``reference``."""
    return (reference - timedelta(days=days_ago)).replace(
        hour=12, minute=0, second=0, microsecond=0
    )


def _cell_of(stamp):
    return (f"d{stamp.timetuple().tm_yday:03d}", _WEEKDAYS[stamp.weekday()])


def _utc(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return stamp.replace(tzinfo=UTC) if stamp.tzinfo is None else stamp.astimezone(UTC)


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
            cell = _cell_of(stamp)
            buckets[_CELL_INDEX[cell]] += 1
            active.add(cell)
    return buckets, len(active)


def _aggregate(year_day_weekdays):
    scope = [0] * len(_CELLS)
    for entry in year_day_weekdays:
        for cell in entry["by_year_day_weekday"]:
            scope[_CELL_INDEX[(cell["day"], cell["weekday"])]] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    day, weekday = _CELLS[index]
    return {"day": day, "weekday": weekday, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["year_day_weekdays"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_year_day_weekday"] == _peak_cell(scope)


def test_workspace_year_day_weekdays_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["year_day_weekdays"]] == list(_DOMAINS)
    for entry in body["year_day_weekdays"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["day"], cell["weekday"]) for cell in entry["by_year_day_weekday"]
        ] == list(_CELLS)
        assert len(entry["by_year_day_weekday"]) == 2562
        for cell in entry["by_year_day_weekday"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_year_day_weekday"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_year_day_weekday"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_year_day_weekdays_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for days_ago in (2, 7, 400):
        for _ in range(3):
            _asset(client, project.id, now=_noon(now, days_ago))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["year_day_weekdays"]}
    assert [entry["domain"] for entry in body["year_day_weekdays"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_year_day_weekday"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 9
    assert asset["peak_year_day_weekday"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_year_day_weekday"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_year_day_weekdays_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _noon(utcnow(), 5)
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client).json()
    entries = {entry["domain"]: entry for entry in body["year_day_weekdays"]}
    expected = _cell_of(stamp)
    asset_cell = next(
        cell for cell in entries["asset"]["by_year_day_weekday"]
        if (cell["day"], cell["weekday"]) == expected
    )
    job_cell = next(
        cell for cell in entries["job"]["by_year_day_weekday"]
        if (cell["day"], cell["weekday"]) == expected
    )
    assert asset_cell["count"] == 1
    assert job_cell["count"] == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_year_day_weekdays_peak_and_busiest_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    stamps = (_noon(now, 3), _noon(now, 6))
    cells = [_cell_of(stamp) for stamp in stamps]
    assert cells[0] != cells[1]
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["year_day_weekdays"]}["asset"]
    buckets = [cell["count"] for cell in asset["by_year_day_weekday"]]
    assert sum(buckets) == 2
    assert asset["active_cells"] == 2
    expected = _peak_cell(buckets)
    assert asset["peak_year_day_weekday"] == expected
    low_cell = min(cells, key=_CELL_INDEX.__getitem__)
    assert (expected["day"], expected["weekday"]) == low_cell
    _assert_whole_scope(body)


def test_workspace_year_day_weekdays_separates_same_weekday_across_days(client):
    _clear(client)
    project = _project(client)
    base = _noon(utcnow(), 10)
    while base.weekday() != 2:  # Wednesday
        base -= timedelta(days=1)
    for index in range(3):
        _asset(client, project.id, now=base - timedelta(days=7 * index))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["year_day_weekdays"]}["asset"]
    cells = {
        (cell["day"], cell["weekday"]): cell["count"]
        for cell in asset["by_year_day_weekday"]
        if cell["count"]
    }
    assert len(cells) == 3
    assert {weekday for _, weekday in cells} == {"wed"}
    assert len({day for day, _ in cells}) == 3
    assert asset["active_cells"] == 3
    _assert_whole_scope(body)


def test_workspace_year_day_weekdays_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["year_day_weekdays"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_year_day_weekday"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_year_day_weekday"])
            assert entry["peak_year_day_weekday"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_year_day_weekdays_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _noon(utcnow(), 4)
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["year_day_weekdays"]}
    assert [cell["count"] for cell in entries["asset"]["by_year_day_weekday"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_year_day_weekday"])
        assert entries[domain]["peak_year_day_weekday"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_year_day_weekdays_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_noon(now, 2))
    _asset(client, project.id, now=_noon(now, 400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["year_day_weekdays"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["year_day_weekdays"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_year_day_weekday"]) == 1
    assert sum(cell["count"] for cell in wide["by_year_day_weekday"]) == 2


def test_workspace_year_day_weekdays_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_year_day_weekdays_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_noon(now, 3))
    _job(client, project.id, now=_noon(now, 6))
    first = _board(client, window=1095).json()
    second = _board(client, window=1095).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
