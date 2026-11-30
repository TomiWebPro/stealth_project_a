"""Authoritative workspace ISO-week/week-of-month directory endpoint tests (success + failure paths)."""

from __future__ import annotations

import calendar
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_WEEKS = tuple(f"w{n:02d}" for n in range(1, 54))
_MONTH_WEEKS = ("wk1", "wk2", "wk3", "wk4", "wk5")
_CELLS = tuple((week, month_week) for week in _WEEKS for month_week in _MONTH_WEEKS)
_KEYS = {
    "iso_week_month_weeks",
    "total_records",
    "busiest_iso_week_month_week",
    "generated_at",
}
_ENTRY_KEYS = {
    "domain",
    "by_iso_week_month_week",
    "peak_iso_week_month_week",
    "active_cells",
}
_COUNT_KEYS = {"iso_week", "month_week", "count"}
_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/iso-week-month-weeks", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="ISO Week Month Week Directory Project", now=None):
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


def _month_week(stamp):
    return _MONTH_WEEKS[min((stamp.day - 1) // 7, len(_MONTH_WEEKS) - 1)]


def _cell(stamp):
    return (_iso_week(stamp), _month_week(stamp))


def _at_noon(value, *, days_ago=0):
    """An in-window UTC timestamp at noon, ``days_ago`` back."""
    return (value - timedelta(days=days_ago)).replace(
        hour=12, minute=0, second=0, microsecond=0
    )


def _month_start_with_31_days(now, *, within_days=1000):
    """The 1st of a past month with 31 days, so wk1..wk5 are all seedable."""
    candidate = now.replace(day=1, hour=12, minute=0, second=0, microsecond=0)
    for _ in range(36):
        candidate = (candidate - timedelta(days=1)).replace(day=1)
        if (now - candidate).days > within_days:
            break
        if calendar.monthrange(candidate.year, candidate.month)[1] == 31:
            return candidate
    raise AssertionError("no 31-day month in the history window")  # pragma: no cover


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


def _aggregate(iso_week_month_weeks):
    scope = [0] * len(_CELLS)
    for entry in iso_week_month_weeks:
        for cell in entry["by_iso_week_month_week"]:
            scope[_CELLS.index((cell["iso_week"], cell["month_week"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    week, month_week = _CELLS[index]
    return {"iso_week": week, "month_week": month_week, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["iso_week_month_weeks"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_iso_week_month_week"] == _peak_cell(scope)


def test_workspace_iso_week_month_weeks_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["iso_week_month_weeks"]] == list(_DOMAINS)
    for entry in body["iso_week_month_weeks"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["iso_week"], cell["month_week"])
            for cell in entry["by_iso_week_month_week"]
        ] == list(_CELLS)
        assert len(entry["by_iso_week_month_week"]) == 53 * 5
        for cell in entry["by_iso_week_month_week"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_iso_week_month_week"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_iso_week_month_week"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_month_weeks_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    for days_ago in (0, 1, 1, 40):
        _asset(client, project.id, now=_at_noon(utcnow(), days_ago=days_ago))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["iso_week_month_weeks"]}
    assert [entry["domain"] for entry in body["iso_week_month_weeks"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_iso_week_month_week"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 4
    assert asset["peak_iso_week_month_week"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_iso_week_month_week"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_month_weeks_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    entries = {entry["domain"]: entry for entry in body["iso_week_month_weeks"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_iso_week_month_week"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_iso_week_month_week"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_iso_week_month_weeks_peak_uses_lowest_cell_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in two distinct cells: the earlier cell in declaration order
    # (w01 first, then wk1 first) must win the tie.
    stamps = (_at_noon(now, days_ago=0), _at_noon(now, days_ago=200))
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_month_weeks"]
    }["asset"]
    scope = [cell["count"] for cell in asset["by_iso_week_month_week"]]
    assert asset["peak_iso_week_month_week"] == _peak_cell(scope)
    assert asset["active_cells"] == len({_cell(stamp) for stamp in stamps})
    _assert_whole_scope(body)


def test_workspace_iso_week_month_weeks_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    body = _board(client).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_month_weeks"]
    }["asset"]
    populated = [
        (cell["iso_week"], cell["month_week"])
        for cell in asset["by_iso_week_month_week"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()))]
    assert asset["active_cells"] == 1
    assert asset["peak_iso_week_month_week"] == {
        "iso_week": populated[0][0], "month_week": populated[0][1], "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_iso_week_month_weeks_distinct_week_of_month_buckets(client):
    _clear(client)
    project = _project(client)
    base = _month_start_with_31_days(utcnow())
    stamps = [base.replace(day=day) for day in (1, 8, 15, 22, 29)]
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_month_weeks"]
    }["asset"]
    populated = [
        (cell["iso_week"], cell["month_week"], cell["count"])
        for cell in asset["by_iso_week_month_week"]
        if cell["count"]
    ]
    assert len(populated) == 5
    assert {cell[1] for cell in populated} == set(_MONTH_WEEKS)
    assert asset["active_cells"] == 5
    _assert_whole_scope(body)


def test_workspace_iso_week_month_weeks_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["iso_week_month_weeks"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_iso_week_month_week"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_iso_week_month_week"])
            assert entry["peak_iso_week_month_week"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_month_weeks_project_scope_and_unknown_project(client):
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
    entries = {entry["domain"]: entry for entry in body["iso_week_month_weeks"]}
    assert [cell["count"] for cell in entries["asset"]["by_iso_week_month_week"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_iso_week_month_week"])
        assert entries[domain]["peak_iso_week_month_week"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_iso_week_month_weeks_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_noon(now, days_ago=2))
    _asset(client, project.id, now=_at_noon(now, days_ago=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["iso_week_month_weeks"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["iso_week_month_weeks"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_iso_week_month_week"]) == 1
    assert sum(cell["count"] for cell in wide["by_iso_week_month_week"]) == 2


def test_workspace_iso_week_month_weeks_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_iso_week_month_weeks_is_deterministic_across_calls(client):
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
