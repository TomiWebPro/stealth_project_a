"""Authoritative workspace day-part directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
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
_PARTS = ("night", "morning", "afternoon", "evening")
_KEYS = {"parts", "total_records", "busiest_part", "generated_at"}
_ENTRY_KEYS = {"domain", "by_part", "peak_part", "active_parts"}
_COUNT_KEYS = {"part", "count"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/day-parts", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Day Part Directory Project", now=None):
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


def _at_hour(reference, hour, *, days_ago=1):
    """An in-window UTC timestamp at `hour` on an earlier day."""
    day = reference.date() - timedelta(days=days_ago)
    return datetime(day.year, day.month, day.day, hour, 0, 0, tzinfo=UTC)


def _utc(value):
    stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return stamp.replace(tzinfo=UTC) if stamp.tzinfo is None else stamp.astimezone(UTC)


def _canonical_parts(client, route, window, **params):
    """Return ``(part buckets, active part count)`` from a canonical feed."""
    response = client.get(f"{PREFIX}/{route}/feed", params={**params, "limit": 200})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    buckets = [0] * 4
    active: set[str] = set()
    for item in response.json()["items"]:
        stamp = _utc(item["created_at"])
        if start <= stamp.date() <= anchor:
            part = _PARTS[stamp.hour // 6]
            buckets[_PARTS.index(part)] += 1
            active.add(part)
    return buckets, len(active)


def _aggregate(parts):
    scope = [0] * 4
    for entry in parts:
        for bucket in entry["by_part"]:
            scope[_PARTS.index(bucket["part"])] += bucket["count"]
    return scope


def _assert_whole_scope(body):
    scope = _aggregate(body["parts"])
    assert body["total_records"] == sum(scope)
    expected = (
        max(_PARTS, key=lambda part: scope[_PARTS.index(part)]) if sum(scope) else None
    )
    assert body["busiest_part"] == expected


def test_workspace_day_parts_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["parts"]] == list(_DOMAINS)
    for entry in body["parts"]:
        assert set(entry) == _ENTRY_KEYS
        assert [bucket["part"] for bucket in entry["by_part"]] == list(_PARTS)
        for bucket in entry["by_part"]:
            assert set(bucket) == _COUNT_KEYS
            assert bucket["count"] == 0
        assert entry["peak_part"] is None
        assert entry["active_parts"] == 0
    assert body["total_records"] == 0
    assert body["busiest_part"] is None
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_day_parts_derives_counts_from_canonical_feeds(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Records in three different day parts so buckets carry record counts.
    for hour in (3, 9, 17):
        _asset(client, project.id, now=_at_hour(now, hour))
        _asset(client, project.id, now=_at_hour(now, hour))
        _asset(client, project.id, now=_at_hour(now, hour))

    response = _board(client, window=365)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["parts"]}
    assert [entry["domain"] for entry in body["parts"]] == list(_DOMAINS)

    buckets, active_parts = _canonical_parts(client, "assets", 365)
    asset = entries["asset"]
    assert [bucket["count"] for bucket in asset["by_part"]] == buckets
    assert asset["active_parts"] == active_parts
    assert sum(buckets) == 9
    assert buckets == [3, 3, 3, 0]
    assert asset["peak_part"] == max(
        _PARTS, key=lambda part: buckets[_PARTS.index(part)]
    )

    job_buckets, job_active = _canonical_parts(client, "jobs", 365)
    assert not any(job_buckets)
    assert job_active == 0
    assert [bucket["count"] for bucket in entries["job"]["by_part"]] == job_buckets

    _assert_whole_scope(body)
    assert body["total_records"] >= sum(buckets)
    assert response.headers["X-Request-ID"]


def test_workspace_day_parts_multiple_domains_contribute_to_scope(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_hour(now, 5))
    _job(client, project.id, now=_at_hour(now, 5))

    body = _board(client).json()
    entries = {entry["domain"]: entry for entry in body["parts"]}
    assert sum(bucket["count"] for bucket in entries["asset"]["by_part"]) == 1
    assert sum(bucket["count"] for bucket in entries["job"]["by_part"]) == 1
    # Other domains (project, activity, …) derive their own records from the
    # same seeded entities, so the whole-scope count is a superset of these two.
    assert body["total_records"] >= 2
    _assert_whole_scope(body)


def test_workspace_day_parts_peak_and_busiest_tie_break_is_night_first(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Equal counts at 22:00 (evening) and 06:00 (morning): morning wins the tie,
    # and a night record that ties both wins because it is canonically first.
    _asset(client, project.id, now=_at_hour(now, 22))
    _asset(client, project.id, now=_at_hour(now, 6))

    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["parts"]}["asset"]
    buckets = [bucket["count"] for bucket in asset["by_part"]]
    assert sum(buckets) == 2
    assert asset["active_parts"] == 2
    assert asset["peak_part"] == "morning"
    # The whole-scope busiest part aggregates every domain (including records
    # stamped at the current clock hour), so it need not equal the asset
    # domain's peak; `_assert_whole_scope` checks it against the real aggregate.
    _assert_whole_scope(body)

    _asset(client, project.id, now=_at_hour(now, 3))
    body = _board(client).json()
    asset = {entry["domain"]: entry for entry in body["parts"]}["asset"]
    assert asset["peak_part"] == "night"


def test_workspace_day_parts_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    buckets, active_parts = _canonical_parts(client, "assets", 365)
    for entry in body["parts"]:
        if entry["domain"] == "asset":
            assert [bucket["count"] for bucket in entry["by_part"]] == buckets
            assert entry["active_parts"] == active_parts
        else:
            assert all(bucket["count"] == 0 for bucket in entry["by_part"])
            assert entry["peak_part"] is None
            assert entry["active_parts"] == 0
    _assert_whole_scope(body)
    assert response.headers["X-Request-ID"]


def test_workspace_day_parts_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=_at_hour(now, 8))
    _asset(client, p2.id, now=_at_hour(now, 8))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    buckets, active_parts = _canonical_parts(client, "assets", 365, project_id=p1.id)
    entries = {entry["domain"]: entry for entry in body["parts"]}
    assert [bucket["count"] for bucket in entries["asset"]["by_part"]] == buckets
    assert entries["asset"]["active_parts"] == active_parts
    assert sum(buckets) == 1
    for domain in _GLOBAL:
        assert all(bucket["count"] == 0 for bucket in entries[domain]["by_part"])
        assert entries[domain]["peak_part"] is None
        assert entries[domain]["active_parts"] == 0
    _assert_whole_scope(body)

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_day_parts_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_hour(now, 4, days_ago=1))
    # The ~13-month-old record only appears once the window reaches back to it.
    _asset(client, project.id, now=_at_hour(now, 4, days_ago=400))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["parts"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=1095).json()["parts"]}["asset"]
    assert sum(bucket["count"] for bucket in narrow["by_part"]) == 1
    assert sum(bucket["count"] for bucket in wide["by_part"]) == 2


def test_workspace_day_parts_validation_envelope(client):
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


def test_workspace_day_parts_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=_at_hour(now, 11))
    _job(client, project.id, now=_at_hour(now, 16))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
