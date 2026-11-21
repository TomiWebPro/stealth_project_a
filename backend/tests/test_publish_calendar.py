"""Authoritative publish calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.asset import Asset, StorageRef
from app.storage.base import Collections

from .conftest import PREFIX
from .test_timeline import _clear, _put, _seed_project

_KEYS = {"days", "total", "total_published", "by_type", "newest_published_at", "generated_at"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/publishes/calendar", params=params)


def _storage():
    return StorageRef(key="k", size_bytes=10, content_type="image/png")


def _publish_asset(client, project_id, asset_type, published, *, now=None, status="ready"):
    """Seed an asset carrying a well-formed publish receipt on ``published``."""
    from app.schemas.common import utcnow

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type=asset_type,
        name="Deliverable",
        status=status,
        creator_id=uuid4(),
        storage=_storage(),
        metadata={
            "publish_receipt": {
                "version": 1,
                "version_folder": "Ver_001",
                "size_bytes": 100,
                "published_at": published.isoformat(),
                "checksum_sha256": "deadbeef",
            }
        },
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def _asset_without_receipt(client, project_id, *, now=None):
    from app.schemas.common import utcnow

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name="Draft",
        status="ready",
        creator_id=uuid4(),
        storage=_storage(),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def _type_counts(entries):
    return [(entry["type"], entry["count"]) for entry in entries]


def _nonzero_types(entries):
    return [(entry["type"], entry["count"]) for entry in entries if entry["count"] > 0]


def test_publish_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_published"] == 0
    # by_type is always zero-filled over the ten canonical asset types.
    assert _type_counts(body["by_type"]) == [
        (t, 0)
        for t in ("image", "video", "audio", "model3d", "splat", "texture", "dataset", "lora", "scene", "resource")
    ]
    assert body["newest_published_at"] is None
    assert body["generated_at"]


def test_publish_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    # Day 1: an image + a video. Day 2: a splat.
    _publish_asset(client, project.id, "image", _DAY_1, now=_DAY_1)
    _publish_asset(client, project.id, "video", _DAY_1, now=_DAY_1)
    _publish_asset(client, project.id, "splat", _DAY_2, now=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_type"}
    assert _nonzero_types(body["days"][0]["by_type"]) == [("image", 1), ("video", 1)]
    assert _nonzero_types(body["days"][1]["by_type"]) == [("splat", 1)]
    assert body["total"] == 2
    assert body["total_published"] == 3
    assert _nonzero_types(body["by_type"]) == [("image", 1), ("video", 1), ("splat", 1)]

    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/publishes").json()
    stats = client.get(f"{PREFIX}/publishes/stats").json()
    assert body["total_published"] == feed["total"] == stats["total_published"]
    assert body["newest_published_at"] == feed["items"][0]["published_at"]


def test_publish_calendar_buckets_by_publish_time_not_creation(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    # Created on day 1 but delivered on day 2 — the day bucket follows the receipt.
    _publish_asset(client, project.id, "image", _DAY_2, now=_DAY_1)

    body = _calendar(client).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-19"]
    feed = client.get(f"{PREFIX}/publishes").json()
    assert body["newest_published_at"] == feed["items"][0]["published_at"]


def test_publish_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, uuid4(), now=_DAY_1)
    second = _seed_project(client, uuid4(), now=_DAY_1)
    _publish_asset(client, first.id, "image", _DAY_1, now=_DAY_1)
    _publish_asset(client, second.id, "video", _DAY_2, now=_DAY_2)

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_published"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _type_counts(body["by_type"])[0] == ("image", 1)

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_publish_calendar_limit_bounds_active_days_not_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _publish_asset(client, project.id, "image", _DAY_1, now=_DAY_1)
    _publish_asset(client, project.id, "video", _DAY_2, now=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_published"] == 2
    assert ("image", 1) in _type_counts(body["by_type"])
    assert ("video", 1) in _type_counts(body["by_type"])


def test_publish_calendar_excludes_deleted_unpublished_and_malformed(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _publish_asset(client, project.id, "image", _DAY_1, now=_DAY_1)

    # Soft-deleted assets drop their publish from the calendar.
    dropped = _publish_asset(client, project.id, "video", _DAY_2, now=_DAY_2)
    dropped.status = "deleted"
    _put(client, Collections.ASSETS, dropped.id, dropped.model_dump(mode="json"))

    # Assets without a receipt are unpublished and excluded.
    _asset_without_receipt(client, project.id, now=_DAY_2)

    # A malformed receipt is excluded like the feed does.
    malformed = _asset_without_receipt(client, project.id, now=_DAY_2)
    malformed.metadata = {"publish_receipt": {"version": "bad"}}
    _put(client, Collections.ASSETS, malformed.id, malformed.model_dump(mode="json"))

    body = _calendar(client).json()
    assert body["total_published"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert ("image", 1) in _type_counts(body["by_type"])


def test_publish_calendar_is_derived_live_from_the_store(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    asset = _publish_asset(client, project.id, "image", _DAY_1, now=_DAY_1)
    assert _calendar(client).json()["total_published"] == 1

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    assert _calendar(client).json()["total_published"] == 0


def test_publish_calendar_validation_errors(client):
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
