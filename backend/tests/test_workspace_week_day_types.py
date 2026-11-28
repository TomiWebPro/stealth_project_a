"""Authoritative workspace ISO-week/day-type directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_DAY_TYPES = ("weekday", "weekend")
_WEEKS = tuple(f"w{i:02d}" for i in range(1, 54))
_CELLS = tuple((week, day_type) for week in _WEEKS for day_type in _DAY_TYPES)
_KEYS = {
    "week_day_types",
    "total_records",
    "busiest_week_day_type",
    "generated_at",
}
_ENTRY_KEYS = {"domain", "by_week_day_type", "peak_week_day_type", "active_cells"}
_COUNT_KEYS = {"week", "day_type", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/week-day-types", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Week-Daytype Directory Project", now=None):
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


def _at_week_day_type(reference, week, target_weekday):
    """An in-window UTC timestamp with the given ISO week and weekday (0=Mon)."""
    iso_year = reference.isocalendar().year
    candidates = []
    for year in (iso_year, iso_year - 1):
        try:
            candidates.append(date.fromisocalendar(year, week, target_weekday + 1))
        except ValueError:  # w53 does not exist in every ISO year
            continue
    day = max(d for d in candidates if d <= reference.date())
    return datetime(day.year, day.month, day.day, 12, 0, 0, tzinfo=UTC)


def _utc(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return stamp.replace(tzinfo=UTC) if stamp.tzinfo is None else stamp.astimezone(UTC)


def _cell(stamp):
    return (f"w{stamp.isocalendar().week:02d}", _DAY_TYPES[1 if stamp.weekday() >= 5 else 0])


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


def test_workspace_week_day_types_empty_store_is_zero_filled(client):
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
        assert len(entry["by_week_day_type"]) == 106
        for cell in entry["by_week_day_type"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_week_day_type"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_week_day_type"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_week_day_types_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    for _ in range(3):
        _asset(client, project.id, now=_at_week_day_type(now, 9, 0))
    for _ in range(2):
        _asset(client, project.id, now=_at_week_day_type(now, 9, 5))
    response = _board(client, window=365)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["week_day_types"]}
    assert [entry["domain"] for entry in body["week_day_types"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_week_day_type"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 5
    assert asset["peak_week_day_type"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_week_day_type"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_week_day_types_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_week_day_type(utcnow(), 23, 2)
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client).json()
    entries = {entry["domain"]: entry for entry in body["week_day_types"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_week_day_type"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_week_day_type"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_week_day_types_peak_prefers_lowest_week(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in w05 and w40 (both weekday); the earlier week must win
    # regardless of the later cell.
    _asset(client, project.id, now=_at_week_day_type(now, 5, 0))
    _asset(client, project.id, now=_at_week_day_type(now, 40, 0))
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["week_day_types"]}["asset"]
    buckets = [cell["count"] for cell in asset["by_week_day_type"]]
    assert sum(buckets) == 2
    assert asset["active_cells"] == 2
    assert asset["peak_week_day_type"] == _peak_cell(buckets)
    assert asset["peak_week_day_type"]["week"] == "w05"
    _assert_whole_scope(body)


def test_workspace_week_day_types_peak_prefers_weekday_at_same_week(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in the same ISO week, one weekday and one weekend; weekday is
    # the lower cell and must win the tie.
    _asset(client, project.id, now=_at_week_day_type(now, 12, 1))
    _asset(client, project.id, now=_at_week_day_type(now, 12, 5))
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["week_day_types"]}["asset"]
    assert asset["active_cells"] == 2
    assert asset["peak_week_day_type"]["week"] == "w12"
    assert asset["peak_week_day_type"]["day_type"] == "weekday"
    _assert_whole_scope(body)


def test_workspace_week_day_types_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    stamp = _at_week_day_type(now, 37, 3)
    _asset(client, project.id, now=stamp)
    body = _board(client, window=365).json()
    asset = {entry["domain"]: entry for entry in body["week_day_types"]}["asset"]
    populated = [
        (cell["week"], cell["day_type"])
        for cell in asset["by_week_day_type"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()))]
    assert asset["active_cells"] == 1
    assert asset["peak_week_day_type"] == {
        "week": populated[0][0],
        "day_type": populated[0][1],
        "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_week_day_types_domain_filter_narrows_single_domain(client):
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


def test_workspace_week_day_types_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _at_week_day_type(utcnow(), 9, 1)
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365, project_id=p1.id)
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


def test_workspace_week_day_types_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=2))
    _asset(client, project.id, now=now - timedelta(days=400))
    narrow = {e["domain"]: e for e in _board(client, window=30).json()["week_day_types"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=1095).json()["week_day_types"]}["asset"]
    assert sum(cell["count"] for cell in narrow["by_week_day_type"]) == 1
    assert sum(cell["count"] for cell in wide["by_week_day_type"]) == 2


def test_workspace_week_day_types_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_week_day_types_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_week_day_type(now, 3, 3))
    _job(client, project.id, now=_at_week_day_type(now, 6, 6))
    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
