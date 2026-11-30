"""Authoritative workspace ISO-week/half-year directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_WEEKS = tuple(f"w{n:02d}" for n in range(1, 54))
_HALVES = ("h1", "h2")
_CELLS = tuple((week, half) for week in _WEEKS for half in _HALVES)
_KEYS = {
    "iso_week_halves",
    "total_records",
    "busiest_iso_week_half",
    "generated_at",
}
_ENTRY_KEYS = {
    "domain",
    "by_iso_week_half",
    "peak_iso_week_half",
    "active_cells",
}
_COUNT_KEYS = {"iso_week", "half", "count"}
_DOMAINS = (
    "activity", "asset", "collaboration", "comment", "conversation", "event",
    "extension", "job", "lineage", "membership", "message", "orchestration",
    "organization", "pipeline", "project", "publish", "retry", "search", "tag",
    "timeline", "upload", "user", "version",
)
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/iso-week-half-years", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="ISO Week Half-Year Directory Project", now=None):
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


def _half(stamp):
    return "h1" if stamp.month <= 6 else "h2"


def _cell(stamp):
    return (_iso_week(stamp), _half(stamp))


def _at_noon(value, *, days_ago=0):
    """An in-window UTC timestamp at noon, ``days_ago`` back."""
    return (value - timedelta(days=days_ago)).replace(
        hour=12, minute=0, second=0, microsecond=0
    )


def _half_starts(now, count=2):
    """Noon on the 1st of the last ``count`` half-year start months (Jan/Jul)."""
    year, month = now.year, (1 if now.month <= 6 else 7)
    starts = []
    for _ in range(count):
        starts.append(
            now.replace(
                year=year, month=month, day=1, hour=12, minute=0, second=0,
                microsecond=0,
            )
        )
        month -= 6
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


def _aggregate(iso_week_halves):
    scope = [0] * len(_CELLS)
    for entry in iso_week_halves:
        for cell in entry["by_iso_week_half"]:
            scope[_CELLS.index((cell["iso_week"], cell["half"]))] += cell["count"]
    return scope


def _peak_cell(scope):
    if not sum(scope):
        return None
    index = max(range(len(_CELLS)), key=lambda i: (scope[i], -i))
    week, half = _CELLS[index]
    return {"iso_week": week, "half": half, "count": scope[index]}


def _assert_whole_scope(body):
    scope = _aggregate(body["iso_week_halves"])
    assert body["total_records"] == sum(scope)
    assert body["busiest_iso_week_half"] == _peak_cell(scope)


def test_workspace_iso_week_half_years_empty_store_is_zero_filled(client):
    _clear(client)
    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["iso_week_halves"]] == list(_DOMAINS)
    for entry in body["iso_week_halves"]:
        assert set(entry) == _ENTRY_KEYS
        assert [
            (cell["iso_week"], cell["half"])
            for cell in entry["by_iso_week_half"]
        ] == list(_CELLS)
        assert len(entry["by_iso_week_half"]) == 53 * 2
        for cell in entry["by_iso_week_half"]:
            assert set(cell) == _COUNT_KEYS
            assert cell["count"] == 0
        assert entry["peak_iso_week_half"] is None
        assert entry["active_cells"] == 0
    assert body["total_records"] == 0
    assert body["busiest_iso_week_half"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_half_years_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    for days_ago in (0, 1, 1, 40):
        _asset(client, project.id, now=_at_noon(utcnow(), days_ago=days_ago))
    response = _board(client, window=1095)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["iso_week_halves"]}
    assert [entry["domain"] for entry in body["iso_week_halves"]] == list(_DOMAINS)
    buckets, active_cells = _canonical_cells(client, "assets", 1095)
    asset = entries["asset"]
    assert [cell["count"] for cell in asset["by_iso_week_half"]] == buckets
    assert asset["active_cells"] == active_cells
    assert sum(buckets) == 4
    assert asset["peak_iso_week_half"] == _peak_cell(buckets)
    job_buckets, job_active = _canonical_cells(client, "jobs", 1095)
    assert not any(job_buckets)
    assert job_active == 0
    assert [cell["count"] for cell in entries["job"]["by_iso_week_half"]] == job_buckets
    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_half_years_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    _job(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    entries = {entry["domain"]: entry for entry in body["iso_week_halves"]}
    assert sum(cell["count"] for cell in entries["asset"]["by_iso_week_half"]) == 1
    assert sum(cell["count"] for cell in entries["job"]["by_iso_week_half"]) == 1
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_iso_week_half_years_peak_uses_lowest_cell_tie_break(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts in two distinct cells: the earlier cell in declaration order
    # (w01 first, then h1 first) must win the tie.
    stamps = (_at_noon(now, days_ago=0), _at_noon(now, days_ago=200))
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_halves"]
    }["asset"]
    scope = [cell["count"] for cell in asset["by_iso_week_half"]]
    assert asset["peak_iso_week_half"] == _peak_cell(scope)
    assert asset["active_cells"] == len({_cell(stamp) for stamp in stamps})
    _assert_whole_scope(body)


def test_workspace_iso_week_half_years_record_lands_in_exact_cell(client):
    _clear(client)
    project = _project(client)
    stamp = _at_noon(utcnow())
    _asset(client, project.id, now=stamp)
    body = _board(client).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_halves"]
    }["asset"]
    populated = [
        (cell["iso_week"], cell["half"])
        for cell in asset["by_iso_week_half"]
        if cell["count"]
    ]
    assert populated == [_cell(_utc(stamp.isoformat()))]
    assert asset["active_cells"] == 1
    assert asset["peak_iso_week_half"] == {
        "iso_week": populated[0][0], "half": populated[0][1], "count": 1,
    }
    _assert_whole_scope(body)


def test_workspace_iso_week_half_years_distinct_half_buckets(client):
    _clear(client)
    project = _project(client)
    stamps = _half_starts(utcnow())
    for stamp in stamps:
        _asset(client, project.id, now=stamp)
    body = _board(client, window=1095).json()
    asset = {
        entry["domain"]: entry for entry in body["iso_week_halves"]
    }["asset"]
    populated = [
        (cell["iso_week"], cell["half"], cell["count"])
        for cell in asset["by_iso_week_half"]
        if cell["count"]
    ]
    assert len(populated) == 2
    assert {cell[1] for cell in populated} == set(_HALVES)
    assert asset["active_cells"] == 2
    _assert_whole_scope(body)


def test_workspace_iso_week_half_years_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)
    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_cells = _canonical_cells(client, "assets", 365)
    for entry in body["iso_week_halves"]:
        if entry["domain"] == "asset":
            assert [cell["count"] for cell in entry["by_iso_week_half"]] == buckets
            assert entry["active_cells"] == active_cells
        else:
            assert all(cell["count"] == 0 for cell in entry["by_iso_week_half"])
            assert entry["peak_iso_week_half"] is None
            assert entry["active_cells"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_iso_week_half_years_project_scope_and_unknown_project(client):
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
    entries = {entry["domain"]: entry for entry in body["iso_week_halves"]}
    assert [cell["count"] for cell in entries["asset"]["by_iso_week_half"]] == buckets
    assert entries["asset"]["active_cells"] == active_cells
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(cell["count"] == 0 for cell in entries[domain]["by_iso_week_half"])
        assert entries[domain]["peak_iso_week_half"] is None
        assert entries[domain]["active_cells"] == 0
    _assert_whole_scope(body)
    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_iso_week_half_years_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_noon(now, days_ago=2))
    _asset(client, project.id, now=_at_noon(now, days_ago=400))
    narrow = {
        e["domain"]: e for e in _board(client, window=30).json()["iso_week_halves"]
    }["asset"]
    wide = {
        e["domain"]: e for e in _board(client, window=1095).json()["iso_week_halves"]
    }["asset"]
    assert sum(cell["count"] for cell in narrow["by_iso_week_half"]) == 1
    assert sum(cell["count"] for cell in wide["by_iso_week_half"]) == 2


def test_workspace_iso_week_half_years_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"}, {"project_id": "not-a-uuid"},
        {"window": 0}, {"window": 1096}, {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_iso_week_half_years_is_deterministic_across_calls(client):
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
