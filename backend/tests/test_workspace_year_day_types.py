"""Authoritative workspace year/day-type directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_YEARS = ("y0", "y1", "y2", "y3")
_DAY_TYPES = ("weekday", "weekend")
_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_CELLS = tuple((year, day_type) for year in _YEARS for day_type in _DAY_TYPES)
_KEYS = {
    "year_day_types",
    "total_records",
    "busiest_year_day_type",
    "generated_at",
}
_ENTRY_KEYS = {"domain", "by_year_day_type", "peak_year_day_type", "active_cells"}
_COUNT_KEYS = {"year", "day_type", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/year-day-types", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Year Daytype Directory Project", now=None):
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


def _at_year_day_type(reference, year, day_type, *, max_days=1095):
    """An in-window UTC timestamp at the given relative-year/day-type cell."""
    day = reference.date()
    for _ in range(max_days + 1):
        index = reference.year - day.year
        if (
            0 <= index < len(_YEARS)
            and _YEARS[index] == year
            and _DAY_TYPES[1 if day.weekday() >= 5 else 0] == day_type
        ):
            # Noon UTC keeps the calendar day (hence year/day-type) unambiguous.
            return datetime(day.year, day.month, day.day, 12, 0, 0, tzinfo=UTC)
        day -= timedelta(days=1)
    raise AssertionError(f"No in-window date for {year}/{day_type}")  # pragma: no cover


def _utc(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return stamp.replace(tzinfo=UTC) if stamp.tzinfo is None else stamp.astimezone(UTC)


def _cell(stamp, anchor_year):
    index = anchor_year - stamp.year
    return (_YEARS[index], _DAY_TYPES[1 if stamp.weekday() >= 5 else 0])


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
            index = anchor.year - stamp.year
            if not 0 <= index < len(_YEARS):
                continue
            cell = _cell(stamp, anchor.year)
            buckets[_CELLS.index(cell)] += 1
            active.add(cell)
    return buckets, len(active)


def _aggregate(year_day_types):
    scope = [0] * len(_CELLS)
    for entry in year_day_types:
        for cell in entry["by_year_day_type"]:
            scope[_CELLS.index((cell["year"], cell["day_type"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    year, day_type = _CELLS[index]
    return {"year": year, "day_type": day_type, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["year_day_types"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_year_day_type"] == _peak_cell(scope)


def test_workspace_year_day_types_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["year_day_types"]] == list(_DOMAINS)
    for entry in body["year_day_types"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["year"], cell["day_type"]) for cell in entry["by_year_day_type"]
        ] == list(_CELLS)
        assert len(entry["by_year_day_type"]) == 8
        for cell in entry["by_year_day_type"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_year_day_type"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_year_day_type"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_year_day_types_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for year, day_type in (("y0", "weekday"), ("y1", "weekend"), ("y2", "weekday")):
        for _ in range(3):
            _asset(client, project.id, now=_at_year_day_type(now, year, day_type))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["year_day_types"]}
    assert [entry["domain"] for entry in body["year_day_types"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_year_day_type"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 9
    assert asset["peak_year_day_type"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_year_day_type"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_year_day_types_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_year_day_type(utcnow(), "y1", "weekday")
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    entries = {entry["domain"]: entry for entry in body["year_day_types"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_year_day_type"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_year_day_type"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_year_day_types_peak_prefers_y0(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in y0 and y1 (both weekday); y0 is the lower cell and must win.
    _asset(client, project.id, now=_at_year_day_type(now, "y0", "weekday"))
    _asset(client, project.id, now=_at_year_day_type(now, "y1", "weekday"))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["year_day_types"]}["asset"]
    buckets = [cell["count"] for cell in asset["by_year_day_type"]]
    assert sum(buckets) == 2
    assert asset["active_cells"] == 2
    assert asset["peak_year_day_type"] == _peak_cell(buckets)
    assert asset["peak_year_day_type"]["year"] == "y0"
    _assert_whole_scope(body)


def test_workspace_year_day_types_peak_prefers_weekday_at_same_year(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in the same relative year, one weekday and one weekend;
    # weekday is the lower cell and must win the tie.
    _asset(client, project.id, now=_at_year_day_type(now, "y1", "weekday"))
    _asset(client, project.id, now=_at_year_day_type(now, "y1", "weekend"))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["year_day_types"]}["asset"]
    assert asset["active_cells"] == 2
    assert asset["peak_year_day_type"]["year"] == "y1"
    assert asset["peak_year_day_type"]["day_type"] == "weekday"
    _assert_whole_scope(body)


def test_workspace_year_day_types_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    stamp = _at_year_day_type(utcnow(), "y2", "weekend")
    _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["year_day_types"]}["asset"]
    populated = [
        (cell["year"], cell["day_type"])
        for cell in asset["by_year_day_type"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()), utcnow().year)]
    assert asset["active_cells"] == 1
    assert asset["peak_year_day_type"] == {
        "year": populated[0][0],
        "day_type": populated[0][1],
        "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_year_day_types_separates_same_day_type_across_relative_years(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # The same day type in three different years must land in three distinct cells.
    for year in ("y0", "y1", "y2"):
        _asset(client, project.id, now=_at_year_day_type(now, year, "weekday"))
    body = _board(client, window=1095).json()
    asset = {entry["domain"]: entry for entry in body["year_day_types"]}["asset"]
    cells = {
        (cell["year"], cell["day_type"]): cell["count"]
        for cell in asset["by_year_day_type"]
    }
    assert cells[("y0", "weekday")] == 1
    assert cells[("y1", "weekday")] == 1
    assert cells[("y2", "weekday")] == 1
    assert asset["active_cells"] == 3
    _assert_whole_scope(body)


def test_workspace_year_day_types_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["year_day_types"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_year_day_type"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_year_day_type"])
            assert entry["peak_year_day_type"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_year_day_types_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _at_year_day_type(utcnow(), "y0", "weekend")
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id, window=1095)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 1095, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["year_day_types"]}
    assert [cell["count"] for cell in entries["asset"]["by_year_day_type"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_year_day_type"])
        assert entries[domain]["peak_year_day_type"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_year_day_types_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=2))
    _asset(client, project.id, now=now - timedelta(days=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["year_day_types"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["year_day_types"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_year_day_type"]) == 1
    assert sum(cell["count"] for cell in wide["by_year_day_type"]) == 2


def test_workspace_year_day_types_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_year_day_types_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_year_day_type(now, "y2", "weekend", max_days=1095))
    _job(client, project.id, now=_at_year_day_type(now, "y1", "weekday"))
    first = _board(client, window=1095).json()
    second = _board(client, window=1095).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
