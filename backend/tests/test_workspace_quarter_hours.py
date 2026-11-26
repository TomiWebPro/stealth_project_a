"""Authoritative workspace quarter-hour directory endpoint tests (success + failure paths)."""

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
_QUARTERS = ("q1", "q2", "q3", "q4")
_QUARTER_MONTH = {"q1": 3, "q2": 6, "q3": 9, "q4": 12}  # last month of each quarter
_HOURS = tuple(range(24))
_CELLS = tuple((quarter, hour) for quarter in _QUARTERS for hour in _HOURS)
_KEYS = {"quarter_hours", "total_records", "busiest_quarter_hour", "generated_at"}
_ENTRY_KEYS = {"domain", "by_quarter_hour", "peak_quarter_hour", "active_cells"}
_COUNT_KEYS = {"quarter", "hour", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/quarter-hours", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Quarter-Hour Directory Project", now=None):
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


def _at_cell(reference, quarter, hour, *, window=365):
    """An in-window UTC timestamp at the given calendar-quarter/hour cell."""
    anchor = reference.date()
    start = anchor - timedelta(days=window - 1)
    month = _QUARTER_MONTH[quarter]
    for year in (reference.year, reference.year - 1):
        day = date(year, month, 1)
        if start <= day <= anchor:
            return datetime(year, month, 1, hour, 7, 0, tzinfo=UTC)
    raise AssertionError(f"No in-window date for quarter {quarter} (window {window})")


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
    active: set[tuple[str, int]] = set()
    for item in response.json()["items"]:
        stamp = _utc(item["created_at"])
        if start <= stamp.date() <= anchor:
            cell = (_QUARTERS[(stamp.month - 1) // 3], stamp.hour)
            buckets[_CELLS.index(cell)] += 1
            active.add(cell)
    return buckets, len(active)


def _aggregate(quarter_hours):
    scope = [0] * len(_CELLS)
    for entry in quarter_hours:
        for cell in entry["by_quarter_hour"]:
            scope[_CELLS.index((cell["quarter"], cell["hour"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    quarter, hour = _CELLS[index]
    return {"quarter": quarter, "hour": hour, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["quarter_hours"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_quarter_hour"] == _peak_cell(scope)


def test_workspace_quarter_hours_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["quarter_hours"]] == list(_DOMAINS)
    for entry in body["quarter_hours"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["quarter"], cell["hour"]) for cell in entry["by_quarter_hour"]
        ] == list(_CELLS)
        for cell in entry["by_quarter_hour"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_quarter_hour"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_quarter_hour"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_quarter_hours_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Several records at three different quarter/hour cells so buckets carry counts.
    for quarter, hour in (("q1", 3), ("q2", 11), ("q4", 23)):
        for _ in range(3):
            _asset(client, project.id, now=_at_cell(now, quarter, hour))

    response = _board(client, window=365)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["quarter_hours"]}
    assert [entry["domain"] for entry in body["quarter_hours"]] == list(_DOMAINS)

    buckets, active_cells = _canonical_cells(client, "assets", 365)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_quarter_hour"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 9
    assert asset["peak_quarter_hour"] == _peak_cell(buckets)

    job_buckets, job_active = _canonical_cells(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_quarter_hour"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_quarter_hours_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_cell(now, "q1", 8))
    _job(client, project.id, now=_at_cell(now, "q1", 8))

    body = _board(client).json()
    entries = {entry["domain"]: entry for entry in body["quarter_hours"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_quarter_hour"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_quarter_hour"]) == 1
    # Other domains (project, activity, …) derive their own records from the
    # same seeded entities, so the whole-scope count is a superset of these two.
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_quarter_hours_peak_and_busiest_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts at two cells: Q1-first, lowest-hour cell wins the tie.
    _asset(client, project.id, now=_at_cell(now, "q4", 20))
    _asset(client, project.id, now=_at_cell(now, "q1", 3))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["quarter_hours"]}["asset"]
    buckets = [cell["count"] for cell in asset["by_quarter_hour"]]
    assert sum(buckets) == 2
    assert asset["active_cells"] == 2
    assert asset["peak_quarter_hour"] == _peak_cell(buckets)
    assert asset["peak_quarter_hour"]["quarter"] == "q1"
    assert asset["peak_quarter_hour"]["hour"] == 3
    _assert_whole_scope(body)


def test_workspace_quarter_hours_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["quarter_hours"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_quarter_hour"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_quarter_hour"])
            assert entry["peak_quarter_hour"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_quarter_hours_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=_at_cell(now, "q2", 17))
    _asset(client, p2.id, now=_at_cell(now, "q2", 17))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["quarter_hours"]}
    assert [cell["count"] for cell in entries["asset"]["by_quarter_hour"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_quarter_hour"])
        assert entries[domain]["peak_quarter_hour"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_quarter_hours_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=10))
    # The ~13-month-old record only appears once the window reaches back to it.
    _asset(client, project.id, now=now - timedelta(days=400))

    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["quarter_hours"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["quarter_hours"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_quarter_hour"]) == 1
    assert sum(cell["count"] for cell in wide["by_quarter_hour"]) == 2


def test_workspace_quarter_hours_validation_envelope(client):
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


def test_workspace_quarter_hours_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_cell(now, "q1", 23))
    _job(client, project.id, now=_at_cell(now, "q2", 14))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
