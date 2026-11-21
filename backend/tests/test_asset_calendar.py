"""Authoritative asset calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import get_args
from uuid import uuid4

from app.schemas.asset import AssetType

from .conftest import PREFIX
from .test_timeline import _clear, _put, _seed_project

_TYPES = list(get_args(AssetType))
_KEYS = {"days", "total", "total_assets", "by_type", "newest_asset_at", "generated_at"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/assets/calendar", params=params)


def _seed_asset(client, project_id, *, now=None, type="image", status="ready"):
    from app.schemas.asset import Asset, StorageRef
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type=type,
        name="Asset",
        status=status,
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="application/octet-stream"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def _type_counts(entries):
    return [(entry["type"], entry["count"]) for entry in entries]


def test_asset_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_assets"] == 0
    assert _type_counts(body["by_type"]) == [(asset_type, 0) for asset_type in _TYPES]
    assert body["newest_asset_at"] is None
    assert body["generated_at"]


def test_asset_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    # Day 1: two images + one video.
    _seed_asset(client, project.id, now=_DAY_1, type="image")
    _seed_asset(client, project.id, now=_DAY_1, type="image")
    _seed_asset(client, project.id, now=_DAY_1, type="video")
    # Day 2: one audio.
    _seed_asset(client, project.id, now=_DAY_2, type="audio")

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [3, 1]
    assert set(body["days"][0]) == {"date", "count", "by_type"}
    assert _type_counts(body["days"][0]["by_type"]) == [
        (asset_type, 2 if asset_type == "image" else 1 if asset_type == "video" else 0)
        for asset_type in _TYPES
    ]
    assert _type_counts(body["days"][1]["by_type"]) == [
        (asset_type, 1 if asset_type == "audio" else 0) for asset_type in _TYPES
    ]
    assert body["total"] == 2
    assert body["total_assets"] == 4
    assert _type_counts(body["by_type"]) == [
        (
            asset_type,
            {"image": 2, "video": 1, "audio": 1}.get(asset_type, 0),
        )
        for asset_type in _TYPES
    ]
    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/assets/feed").json()
    stats = client.get(f"{PREFIX}/assets/stats").json()
    assert body["total_assets"] == feed["total"] == stats["total"]
    assert body["newest_asset_at"] == feed["items"][0]["created_at"]


def test_asset_calendar_type_filter_narrows_days_and_counts(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, project.id, now=_DAY_1, type="image")
    _seed_asset(client, project.id, now=_DAY_2, type="video")

    body = _calendar(client, type="image").json()
    assert body["total_assets"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _type_counts(body["days"][0]["by_type"]) == [
        (asset_type, 1 if asset_type == "image" else 0) for asset_type in _TYPES
    ]
    assert _type_counts(body["by_type"]) == [
        (asset_type, 1 if asset_type == "image" else 0) for asset_type in _TYPES
    ]
    assert body["newest_asset_at"] == _DAY_1.isoformat().replace("+00:00", "Z")


def test_asset_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, uuid4(), now=_DAY_1)
    second = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, first.id, now=_DAY_1, type="image")
    _seed_asset(client, second.id, now=_DAY_2, type="video")

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_assets"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _type_counts(body["by_type"]) == [
        (asset_type, 1 if asset_type == "image" else 0) for asset_type in _TYPES
    ]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_asset_calendar_limit_bounds_active_days(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    for day in (_DAY_1, _DAY_2):
        _seed_asset(client, project.id, now=day, type="image")

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_assets"] == 2
    assert _type_counts(body["by_type"]) == [
        (asset_type, 2 if asset_type == "image" else 0) for asset_type in _TYPES
    ]


def test_asset_calendar_excludes_deleted_assets(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, project.id, now=_DAY_1, type="image", status="ready")
    _seed_asset(client, project.id, now=_DAY_2, type="video", status="deleted")

    body = _calendar(client).json()
    assert body["total_assets"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _type_counts(body["by_type"]) == [
        (asset_type, 1 if asset_type == "image" else 0) for asset_type in _TYPES
    ]
    assert body["newest_asset_at"] == _DAY_1.isoformat().replace("+00:00", "Z")


def test_asset_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"type": "bogus"},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
