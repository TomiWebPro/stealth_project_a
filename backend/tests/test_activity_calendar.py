"""Authoritative activity calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from .conftest import PREFIX
from .test_timeline import (
    _clear,
    _put,
    _seed_comment,
    _seed_job,
    _seed_project,
)

_KINDS = ["asset", "publish", "job", "comment"]
_KEYS = {
    "days",
    "total",
    "total_events",
    "by_kind",
    "newest_event_at",
    "generated_at",
}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/activity/calendar", params=params)


def _seed_asset(client, project_id, *, created_at, updated_at=None, publish=False):
    from app.schemas.asset import Asset, StorageRef
    from app.storage.base import Collections

    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name="Character sheet",
        status="ready",
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=created_at,
        updated_at=updated_at or created_at,
        metadata={"publish_receipt": {"comment": "v1", "publisher": str(uuid4())}}
        if publish
        else {},
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def test_activity_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_events"] == 0
    assert body["by_kind"] == [{"kind": kind, "count": 0} for kind in _KINDS]
    assert body["newest_event_at"] is None
    assert body["generated_at"]


def test_activity_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    # Day 1: an asset + its publish receipt, a job and a comment (4 events).
    _seed_asset(client, project.id, created_at=_DAY_1, publish=True)
    _seed_job(client, project.id, now=_DAY_1)
    _seed_comment(client, project.id, now=_DAY_1)
    # Day 2: one bare asset (no publish receipt).
    _seed_asset(client, project.id, created_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    # Newest active day first, each day's per-kind buckets summing to its count.
    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert body["days"][0]["count"] == 4
    assert body["days"][1]["count"] == 1
    for day in body["days"]:
        assert [row["kind"] for row in day["by_kind"]] == _KINDS
        assert sum(row["count"] for row in day["by_kind"]) == day["count"]

    assert body["total"] == 2
    assert body["total_events"] == 5
    assert [row["kind"] for row in body["by_kind"]] == _KINDS
    assert {row["kind"]: row["count"] for row in body["by_kind"]} == {
        "asset": 2,
        "publish": 1,
        "job": 1,
        "comment": 1,
    }
    assert sum(row["count"] for row in body["by_kind"]) == body["total_events"]
    assert sum(day["count"] for day in body["days"]) == body["total_events"]
    assert body["total_events"] == client.get(f"{PREFIX}/activity").json()["total"]

    # Recency agrees with the feed because both reuse the derivation.
    feed = client.get(f"{PREFIX}/activity", params={"limit": 200}).json()
    assert body["newest_event_at"] == max(event["timestamp"] for event in feed["events"])


def test_activity_calendar_limit_bounds_page_not_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, project.id, created_at=_DAY_1, publish=True)
    _seed_asset(client, project.id, created_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert len(body["days"]) == 1
    assert body["days"][0]["date"] == "2026-11-20"
    # Whole-scope counters and breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_events"] == 3
    assert sum(row["count"] for row in body["by_kind"]) == 3


def test_activity_calendar_project_scope_unknown_and_malformed(client):
    _clear(client)
    target = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, target.id, created_at=_DAY_1, publish=True)
    _seed_job(client, target.id, now=_DAY_1)
    _seed_comment(client, target.id, now=_DAY_1)
    other = _seed_project(client, uuid4(), now=_DAY_2)
    _seed_asset(client, other.id, created_at=_DAY_2)

    scoped = _calendar(client, project_id=target.id)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_events"] == 4
    assert body["total"] == 1
    assert body["days"][0]["date"] == "2026-11-20"

    missing = _calendar(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]

    malformed = _calendar(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]


def test_activity_calendar_invalid_limit_uses_shared_envelope(client):
    _clear(client)

    for limit in (0, 366):
        response = _calendar(client, limit=limit)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]


def test_activity_calendar_buckets_each_event_by_its_own_timestamp(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_2)
    # The asset event lands on day 2 (created_at) but its publish event on day 1
    # (updated_at), proving days are derived per event from the feed, not per asset.
    _seed_asset(
        client, project.id, created_at=_DAY_2, updated_at=_DAY_1, publish=True
    )

    body = _calendar(client).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    counts = {row["kind"]: row["count"] for row in body["by_kind"]}
    assert counts["asset"] == 1
    assert counts["publish"] == 1


def test_activity_calendar_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _calendar(client).json()["total_events"] == 0

    project = _seed_project(client, uuid4(), now=_DAY_1)
    # A project alone is not an activity event.
    assert _calendar(client).json()["total_events"] == 0

    asset = _seed_asset(client, project.id, created_at=_DAY_1, publish=True)
    first = _calendar(client).json()
    assert first["total_events"] == 2
    assert first["days"][0]["date"] == "2026-11-20"

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    second = _calendar(client).json()
    assert second["total_events"] == 0
    assert {row["kind"]: row["count"] for row in second["by_kind"]} == {
        kind: 0 for kind in _KINDS
    }
