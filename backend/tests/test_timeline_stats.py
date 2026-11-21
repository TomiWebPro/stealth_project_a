"""Authoritative unified timeline statistics endpoint tests (success + failure)."""

from __future__ import annotations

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
    "total_entries",
    "total_projects",
    "by_kind",
    "by_project",
    "newest_entry_at",
    "generated_at",
}


def _stats(client, **params):
    return client.get(f"{PREFIX}/timeline/stats", params=params)


def _feed(client):
    return client.get(f"{PREFIX}/timeline").json()


def test_timeline_stats_empty_store_is_zero_filled(client):
    _clear(client)

    response = _stats(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["total_entries"] == 0
    assert body["total_projects"] == 0
    assert body["by_kind"] == [{"kind": kind, "count": 0} for kind in _KINDS]
    assert body["by_project"] == []
    assert body["newest_entry_at"] is None
    assert body["generated_at"]


def test_timeline_stats_derives_totals_breakdowns_and_recency(client):
    _clear(client)
    project_id = _seed_everything(client)

    response = _stats(client)
    assert response.status_code == 200
    body = response.json()

    assert body["total_entries"] == 7
    assert body["total_projects"] == 1
    assert body["by_kind"] == [{"kind": kind, "count": 1} for kind in _KINDS]
    assert sum(row["count"] for row in body["by_kind"]) == body["total_entries"]
    assert body["by_project"] == [{"project_id": str(project_id), "entries": 7}]

    # Recency and counts agree with the feed because both reuse the derivation.
    feed = _feed(client)
    assert feed["total"] == body["total_entries"]
    assert body["newest_entry_at"] == max(
        item["occurred_at"] for item in feed["items"]
    )


def test_timeline_stats_project_scope_unknown_and_malformed(client):
    _clear(client)
    target = _seed_everything(client)
    other = _seed_everything(client)

    scoped = _stats(client, project_id=target)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_entries"] == 7
    assert body["total_projects"] == 1
    assert body["by_project"] == [{"project_id": str(target), "entries": 7}]

    # Unknown-but-well-formed project uses the shared 404 envelope.
    missing = _stats(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]

    malformed = _stats(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]

    # Unscoped snapshot spans every project.
    assert _stats(client).json()["total_projects"] == 2
    assert str(target) != str(other)


def test_timeline_stats_by_project_ordering_is_deterministic(client):
    from datetime import timedelta

    from app.schemas.common import utcnow

    _clear(client)
    low, high = uuid4(), uuid4()
    if low > high:
        low, high = high, low
    now = utcnow()

    # Each project has a project entry plus one asset entry; a third project has
    # only its own entry, so ordering is by descending count then ascending id.
    _seed_project(client, low, now=now)
    _seed_asset(client, low, now=now - timedelta(minutes=1))
    _seed_project(client, high, now=now)
    _seed_asset(client, high, now=now - timedelta(minutes=1))
    lone = uuid4()
    _seed_project(client, lone, now=now)

    body = _stats(client).json()
    assert body["total_projects"] == 3
    assert body["by_project"] == [
        {"project_id": str(low), "entries": 2},
        {"project_id": str(high), "entries": 2},
        {"project_id": str(lone), "entries": 1},
    ]
    assert sum(row["entries"] for row in body["by_project"]) == body["total_entries"]


def test_timeline_stats_excludes_deleted_assets_and_orphan_messages(client):
    from .test_timeline import _seed_conversation, _seed_message

    _clear(client)
    project_id = _seed_everything(client)
    _seed_asset(client, project_id, status="deleted")
    conversation = _seed_conversation(client, project_id)
    _seed_message(client, conversation.id, orphan=True)

    body = _stats(client).json()
    counts = {row["kind"]: row["count"] for row in body["by_kind"]}
    assert body["total_entries"] == 8
    assert counts["asset"] == 1  # deleted asset excluded
    assert counts["message"] == 1  # orphan message excluded
    assert counts["conversation"] == 2


def test_timeline_stats_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _stats(client).json()["total_entries"] == 0

    project_id = _seed_project(client, uuid4()).id
    first = _stats(client).json()
    assert first["total_entries"] == 1
    assert first["total_projects"] == 1
    assert first["newest_entry_at"] is not None

    asset = _seed_asset(client, project_id)
    second = _stats(client).json()
    assert second["total_entries"] == 2
    assert {row["kind"]: row["count"] for row in second["by_kind"]}["asset"] == 1

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    third = _stats(client).json()
    assert third["total_entries"] == 1
    assert third["by_kind"] == [{"kind": kind, "count": 1 if kind == "project" else 0} for kind in _KINDS]
