"""Authoritative timeline activity calendar endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from .conftest import PREFIX
from .test_timeline import (
    _clear,
    _seed_asset,
    _seed_everything,
    _seed_project,
)

_KINDS = ["project", "asset", "job", "conversation", "message", "comment", "upload"]
_KEYS = {
    "days",
    "total",
    "total_entries",
    "by_kind",
    "newest_entry_at",
    "generated_at",
}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/timeline/calendar", params=params)


def _seed_two_days(client):
    """Seed seven entries on day 1 and a project + asset on day 2."""
    project_id = _seed_everything(client, now=_DAY_1)
    _seed_project(client, uuid4(), now=_DAY_2)
    _seed_asset(client, uuid4(), now=_DAY_2)
    return project_id


def test_timeline_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_entries"] == 0
    assert body["by_kind"] == [{"kind": kind, "count": 0} for kind in _KINDS]
    assert body["newest_entry_at"] is None
    assert body["generated_at"]


def test_timeline_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    _seed_two_days(client)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    # Newest active day first, each day's per-kind buckets summing to its count.
    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert body["days"][0]["count"] == 7
    assert body["days"][1]["count"] == 2
    for day in body["days"]:
        assert [row["kind"] for row in day["by_kind"]] == _KINDS
        assert sum(row["count"] for row in day["by_kind"]) == day["count"]

    assert body["total"] == 2
    assert body["total_entries"] == 9
    assert [row["kind"] for row in body["by_kind"]] == _KINDS
    assert sum(row["count"] for row in body["by_kind"]) == body["total_entries"]
    assert sum(day["count"] for day in body["days"]) == body["total_entries"]

    # Recency agrees with the feed because both reuse the derivation.
    feed = client.get(f"{PREFIX}/timeline").json()
    assert body["newest_entry_at"] == max(item["occurred_at"] for item in feed["items"])


def test_timeline_calendar_limit_bounds_page_not_totals(client):
    _clear(client)
    _seed_two_days(client)

    body = _calendar(client, limit=1).json()
    assert len(body["days"]) == 1
    assert body["days"][0]["date"] == "2026-11-20"
    # Whole-scope counters and breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_entries"] == 9
    assert sum(row["count"] for row in body["by_kind"]) == 9


def test_timeline_calendar_project_scope_unknown_and_malformed(client):
    _clear(client)
    target = _seed_everything(client, now=_DAY_1)
    _seed_everything(client, now=_DAY_2)

    scoped = _calendar(client, project_id=target)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_entries"] == 7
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


def test_timeline_calendar_invalid_limit_uses_shared_envelope(client):
    _clear(client)

    for limit in (0, 366):
        response = _calendar(client, limit=limit)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]


def test_timeline_calendar_excludes_deleted_assets_and_orphan_messages(client):
    from .test_timeline import _seed_conversation, _seed_message

    _clear(client)
    project_id = _seed_everything(client, now=_DAY_1)
    _seed_asset(client, project_id, now=_DAY_1, status="deleted")
    conversation = _seed_conversation(client, project_id, now=_DAY_1)
    _seed_message(client, conversation.id, now=_DAY_1, orphan=True)

    body = _calendar(client).json()
    assert body["total_entries"] == 8  # 7 + 1 orphan conversation; deleted asset + orphan message excluded
    counts = {row["kind"]: row["count"] for row in body["by_kind"]}
    assert counts["asset"] == 1
    assert counts["message"] == 1
    assert counts["conversation"] == 2


def test_timeline_calendar_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _calendar(client).json()["total_entries"] == 0

    project_id = _seed_project(client, uuid4(), now=_DAY_1).id
    first = _calendar(client).json()
    assert first["total_entries"] == 1
    assert first["days"][0]["date"] == "2026-11-20"

    asset = _seed_asset(client, project_id, now=_DAY_1 + timedelta(hours=1))
    second = _calendar(client).json()
    assert second["total_entries"] == 2

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    third = _calendar(client).json()
    assert third["total_entries"] == 1
    assert {row["kind"]: row["count"] for row in third["by_kind"]}["asset"] == 0
