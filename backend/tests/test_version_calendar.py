"""Authoritative version calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.asset import AssetVersion, StorageRef
from app.storage.base import Collections

from .conftest import PREFIX
from .test_timeline import _clear, _put, _seed_project

_KEYS = {"days", "total", "total_versions", "by_version", "newest_version_at", "generated_at"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/versions/calendar", params=params)


def _seed_asset(client, project_id, *, now=None):
    from app.schemas.asset import Asset
    from app.schemas.common import utcnow

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name="Asset",
        status="ready",
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="application/octet-stream"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def _seed_version(client, asset_id, version, *, now=None):
    from app.schemas.common import utcnow

    now = now or utcnow()
    record = AssetVersion(
        asset_id=asset_id,
        version=version,
        storage=StorageRef(key="k", size_bytes=10, content_type="application/octet-stream"),
        created_at=now,
        created_by=uuid4(),
    )
    _put(client, Collections.ASSET_VERSIONS, f"{asset_id}:{version}", record.model_dump(mode="json"))
    return record


def _version_counts(entries):
    return [(entry["version"], entry["count"]) for entry in entries]


def test_version_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_versions"] == 0
    assert body["by_version"] == []
    assert body["newest_version_at"] is None
    assert body["generated_at"]


def test_version_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    asset = _seed_asset(client, project.id, now=_DAY_1)
    # Day 1: v1 + v2. Day 2: v3.
    _seed_version(client, asset.id, 1, now=_DAY_1)
    _seed_version(client, asset.id, 2, now=_DAY_1)
    _seed_version(client, asset.id, 3, now=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_version"}
    assert _version_counts(body["days"][0]["by_version"]) == [(1, 1), (2, 1)]
    assert _version_counts(body["days"][1]["by_version"]) == [(3, 1)]
    assert body["total"] == 2
    assert body["total_versions"] == 3
    assert _version_counts(body["by_version"]) == [(1, 1), (2, 1), (3, 1)]

    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/versions/feed").json()
    stats = client.get(f"{PREFIX}/versions/stats").json()
    assert body["total_versions"] == feed["total"] == stats["total_versions"]
    assert body["newest_version_at"] == feed["items"][0]["created_at"]
    assert _version_counts(body["by_version"]) == _version_counts(stats["by_version"])


def test_version_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, uuid4(), now=_DAY_1)
    second = _seed_project(client, uuid4(), now=_DAY_1)
    first_asset = _seed_asset(client, first.id, now=_DAY_1)
    second_asset = _seed_asset(client, second.id, now=_DAY_1)
    _seed_version(client, first_asset.id, 1, now=_DAY_1)
    _seed_version(client, second_asset.id, 1, now=_DAY_2)

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_versions"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _version_counts(body["by_version"]) == [(1, 1)]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_version_calendar_limit_bounds_active_days_not_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    asset = _seed_asset(client, project.id, now=_DAY_1)
    _seed_version(client, asset.id, 1, now=_DAY_1)
    _seed_version(client, asset.id, 2, now=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_versions"] == 2
    assert _version_counts(body["by_version"]) == [(1, 1), (2, 1)]


def test_version_calendar_excludes_deleted_and_unknown_assets(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    keep = _seed_asset(client, project.id, now=_DAY_1)
    drop = _seed_asset(client, project.id, now=_DAY_1)
    _seed_version(client, keep.id, 1, now=_DAY_1)
    _seed_version(client, drop.id, 1, now=_DAY_2)

    # Soft-deleted assets drop all their versions from the calendar.
    store = client.app.state.store
    drop.status = "deleted"
    _put(client, Collections.ASSETS, drop.id, drop.model_dump(mode="json"))
    body = _calendar(client).json()
    assert body["total_versions"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _version_counts(body["by_version"]) == [(1, 1)]

    # A version record for an unknown asset cannot be attributed and is excluded.
    _seed_version(client, uuid4(), 9, now=_DAY_2)
    assert _calendar(client).json()["total_versions"] == 1


def test_version_calendar_is_derived_live_from_the_store(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    asset = _seed_asset(client, project.id, now=_DAY_1)
    assert _calendar(client).json()["total_versions"] == 0

    _seed_version(client, asset.id, 1, now=_DAY_1)
    assert _calendar(client).json()["total_versions"] == 1

    client.app.state.store.delete(Collections.ASSET_VERSIONS, f"{asset.id}:1")
    assert _calendar(client).json()["total_versions"] == 0


def test_version_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
