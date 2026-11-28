"""Authoritative workspace day-type/weekday directory endpoint tests (success + failure paths)."""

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
_DAY_TYPES = ("weekday", "weekend")
_WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
_CELLS = tuple((day_type, weekday) for day_type in _DAY_TYPES for weekday in _WEEKDAYS)
_KEYS = {
    "day_type_weekdays",
    "total_records",
    "busiest_day_type_weekday",
    "generated_at",
}
_ENTRY_KEYS = {"domain", "by_day_type_weekday", "peak_day_type_weekday", "active_cells"}
_COUNT_KEYS = {"day_type", "weekday", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/day-type-weekdays", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Day-Type-Weekday Directory Project", now=None):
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


def _at_weekday(reference, target_weekday):
    """An in-window UTC timestamp at a recent date with the given weekday (0=Mon)."""
    today = reference.date()
    day = today - timedelta(days=(today.weekday() - target_weekday) % 7)
    return datetime(day.year, day.month, day.day, 12, 0, 0, tzinfo=UTC)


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
            cell = ("weekend" if stamp.weekday() >= 5 else "weekday", _WEEKDAYS[stamp.weekday()])
            buckets[_CELLS.index(cell)] += 1
            active.add(cell)
    return buckets, len(active)


def _aggregate(day_type_weekdays):
    scope = [0] * len(_CELLS)
    for entry in day_type_weekdays:
        for cell in entry["by_day_type_weekday"]:
            scope[_CELLS.index((cell["day_type"], cell["weekday"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    day_type, weekday = _CELLS[index]
    return {"day_type": day_type, "weekday": weekday, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["day_type_weekdays"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_day_type_weekday"] == _peak_cell(scope)


def test_workspace_day_type_weekdays_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["day_type_weekdays"]] == list(_DOMAINS)
    for entry in body["day_type_weekdays"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["day_type"], cell["weekday"]) for cell in entry["by_day_type_weekday"]
        ] == list(_CELLS)
        assert len(entry["by_day_type_weekday"]) == 14
        for cell in entry["by_day_type_weekday"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_day_type_weekday"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_day_type_weekday"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_day_type_weekdays_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Three weekday (Monday) and two weekend (Saturday) records.
    for _ in range(3):
        _asset(client, project.id, now=_at_weekday(now, 0))
    for _ in range(2):
        _asset(client, project.id, now=_at_weekday(now, 5))
    response = _board(client, window=7)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["day_type_weekdays"]}
    assert [entry["domain"] for entry in body["day_type_weekdays"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 7)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_day_type_weekday"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 5
    assert asset["peak_day_type_weekday"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 7)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_day_type_weekday"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_day_type_weekdays_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_weekday(utcnow(), 2)
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client).json()
    entries = {entry["domain"]: entry for entry in body["day_type_weekdays"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_day_type_weekday"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_day_type_weekday"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_day_type_weekdays_peak_and_busiest_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts; the earlier (weekday/Monday) cell must win over weekend/Saturday.
    _asset(client, project.id, now=_at_weekday(now, 0))
    _asset(client, project.id, now=_at_weekday(now, 5))
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["day_type_weekdays"]}["asset"]
    buckets = [cell["count"] for cell in asset["by_day_type_weekday"]]
    assert sum(buckets) == 2
    assert asset["active_cells"] == 2
    assert asset["peak_day_type_weekday"] == _peak_cell(buckets)
    assert asset["peak_day_type_weekday"]["day_type"] == "weekday"
    assert asset["peak_day_type_weekday"]["weekday"] == "mon"
    _assert_whole_scope(body)


def test_workspace_day_type_weekdays_mismatched_type_cells_stay_zero(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_weekday(now, 0))
    _asset(client, project.id, now=_at_weekday(now, 5))
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["day_type_weekdays"]}["asset"]
    cells = {(cell["day_type"], cell["weekday"]): cell["count"] for cell in asset["by_day_type_weekday"]}
    assert cells[("weekday", "mon")] == 1
    assert cells[("weekend", "sat")] == 1
    # weekday/weekend is derived from the same weekday, so mismatches stay empty.
    assert cells[("weekend", "mon")] == 0
    assert cells[("weekday", "sat")] == 0
    assert asset["active_cells"] == 2
    _assert_whole_scope(body)


def test_workspace_day_type_weekdays_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["day_type_weekdays"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_day_type_weekday"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_day_type_weekday"])
            assert entry["peak_day_type_weekday"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_day_type_weekdays_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    stamp = _at_weekday(utcnow(), 1)
    _asset(client, p1.id, now=stamp)
    _asset(client, p2.id, now=stamp)
    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["day_type_weekdays"]}
    assert [cell["count"] for cell in entries["asset"]["by_day_type_weekday"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_day_type_weekday"])
        assert entries[domain]["peak_day_type_weekday"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_day_type_weekdays_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=2))
    _asset(client, project.id, now=now - timedelta(days=400))
    narrow = {e["domain"]: e for e in _board(client, window=30).json()["day_type_weekdays"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=1095).json()["day_type_weekdays"]}["asset"]
    assert sum(cell["count"] for cell in narrow["by_day_type_weekday"]) == 1
    assert sum(cell["count"] for cell in wide["by_day_type_weekday"]) == 2


def test_workspace_day_type_weekdays_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_day_type_weekdays_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_weekday(now, 3))
    _job(client, project.id, now=_at_weekday(now, 6))
    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
