"""Authoritative message-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX
from .test_message_feed import (
    _FIXED_TS,
    _clear,
    _conversation,
    _message,
    _project,
    _seed_conversation,
    _seed_message,
)

_KEYS = {
    "counts",
    "by_role",
    "by_status",
    "by_conversation",
    "recent_messages",
    "newest_message_at",
    "average_content_length",
    "generated_at",
}
_COUNT_KEYS = {"total", "total_conversations", "total_projects", "total_attachments"}
_ROLES = ["system", "user", "assistant", "tool"]
_STATUSES = ["pending", "streaming", "complete", "error"]
_ITEM_KEYS = {
    "message_id",
    "conversation_id",
    "conversation_title",
    "project_id",
    "project_name",
    "role",
    "status",
    "content_preview",
    "attachment_count",
    "operation_id",
    "created_at",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/messages/overview", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/messages/stats", params=params).json()


def _feed(client, **params):
    return client.get(f"{PREFIX}/messages/feed", params=params).json()


def test_message_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    p = _project(client)["id"]
    c = _conversation(client, p, initial_message="hello")["id"]
    _message(client, c, role="assistant", content="world")

    response = _overview(client, recent_limit=5)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS

    stats = _stats(client)
    feed = _feed(client, limit=50)
    assert body["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert body["by_role"] == stats["by_role"]
    assert body["by_status"] == stats["by_status"]
    assert body["by_conversation"] == stats["by_conversation"]
    assert body["newest_message_at"] == stats["newest_message_at"]
    assert body["average_content_length"] == stats["average_content_length"]

    # recent_messages is the bounded deterministic page from /messages/feed.
    assert [row["message_id"] for row in body["recent_messages"]] == [
        row["message_id"] for row in feed["items"][:5]
    ]
    assert all(set(row) == _ITEM_KEYS for row in body["recent_messages"])

    # Whole-scope counts are never bounded by the page and agree with both views.
    assert body["counts"]["total"] == stats["total"] == feed["total"]
    assert sum(bucket["count"] for bucket in body["by_role"]) == feed["total"]
    assert sum(bucket["count"] for bucket in body["by_status"]) == feed["total"]


def test_message_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)
    body = _overview(client).json()

    assert body["counts"] == {
        "total": 0,
        "total_conversations": 0,
        "total_projects": 0,
        "total_attachments": 0,
    }
    assert [entry["role"] for entry in body["by_role"]] == _ROLES
    assert all(entry["count"] == 0 for entry in body["by_role"])
    assert [entry["status"] for entry in body["by_status"]] == _STATUSES
    assert all(entry["count"] == 0 for entry in body["by_status"])
    assert body["by_conversation"] == []
    assert body["recent_messages"] == []
    assert body["newest_message_at"] is None
    assert body["average_content_length"] == 0.0
    assert body["generated_at"]


def test_message_domain_overview_scopes_narrow_both_source_views(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    c1 = _conversation(client, p1, "C1", initial_message="one")["id"]
    c2 = _conversation(client, p2, "C2", initial_message="two")["id"]
    _message(client, c1, role="assistant", content="reply one")

    # conversation_id narrows both derivations identically.
    scoped = _overview(client, conversation_id=c1, recent_limit=50).json()
    scoped_stats = _stats(client, conversation_id=c1)
    scoped_feed = _feed(client, conversation_id=c1, limit=50)
    assert scoped["counts"] == {key: scoped_stats[key] for key in _COUNT_KEYS}
    assert scoped["counts"]["total"] == 2
    assert scoped["by_role"] == scoped_stats["by_role"]
    assert [row["message_id"] for row in scoped["recent_messages"]] == [
        row["message_id"] for row in scoped_feed["items"]
    ]
    assert all(row["conversation_id"] == c1 for row in scoped["recent_messages"])
    assert [row["conversation_id"] for row in scoped["by_conversation"]] == [c1]

    # project_id narrows both derivations identically.
    p1_body = _overview(client, project_id=p1, recent_limit=50).json()
    assert p1_body["counts"] == {
        key: _stats(client, project_id=p1)[key] for key in _COUNT_KEYS
    }
    assert p1_body["counts"]["total"] == 2
    assert {row["project_id"] for row in p1_body["recent_messages"]} == {p1}

    # role narrows both derivations identically.
    assistant = _overview(client, role="assistant", recent_limit=50).json()
    assistant_stats = _stats(client, role="assistant")
    assistant_feed = _feed(client, role="assistant", limit=50)
    assert assistant["counts"] == {key: assistant_stats[key] for key in _COUNT_KEYS}
    assert assistant["counts"]["total"] == 1
    assert [row["message_id"] for row in assistant["recent_messages"]] == [
        row["message_id"] for row in assistant_feed["items"]
    ]
    assert all(row["role"] == "assistant" for row in assistant["recent_messages"])

    global_body = _overview(client).json()
    assert global_body["counts"]["total"] == 3
    assert global_body["counts"]["total_conversations"] == 2


def test_message_domain_overview_recent_limit_bounds_only_the_page(client):
    _clear(client)
    p = _project(client)["id"]
    c = _conversation(client, p, initial_message="hello")["id"]
    _message(client, c, role="assistant", content="a")
    _message(client, c, role="assistant", content="b")

    stats = _stats(client)
    full = _overview(client, recent_limit=50).json()
    page = _overview(client, recent_limit=1).json()

    assert len(page["recent_messages"]) == 1
    assert page["recent_messages"] == full["recent_messages"][:1]
    # Totals, breakdowns, average and recency stay whole-scope.
    assert page["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert page["counts"] == full["counts"]
    assert page["by_role"] == full["by_role"]
    assert page["by_status"] == full["by_status"]
    assert page["by_conversation"] == full["by_conversation"]
    assert page["newest_message_at"] == full["newest_message_at"]
    assert page["average_content_length"] == full["average_content_length"]


def test_message_domain_overview_is_derived_live_and_skips_orphans(client):
    _clear(client)
    p = _project(client)["id"]
    c = _conversation(client, p, initial_message="hello")["id"]
    before = _overview(client).json()
    assert before["counts"]["total"] == 1

    _message(client, c, role="assistant", content="reply")
    after = _overview(client).json()
    assert after["counts"]["total"] == 2
    assert after["recent_messages"][0]["role"] == "assistant"

    # A message whose parent conversation is missing is excluded everywhere,
    # matching /messages/feed and /messages/stats.
    _seed_message(client, uuid4(), uuid4(), _FIXED_TS, content="orphan")
    after_orphan = _overview(client).json()
    assert after_orphan["counts"]["total"] == 2
    assert after_orphan == after or after_orphan["counts"] == after["counts"]


def test_message_domain_overview_literal_route_wins_over_nested_detail(client):
    _clear(client)
    p = _project(client, "P1")["id"]
    c = _conversation(client, p, "C1", initial_message="hello")["id"]

    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The nested single-message route still resolves a real message id.
    message_id = _feed(client)["items"][0]["message_id"]
    detail = client.get(f"{PREFIX}/conversations/{c}/messages/{message_id}/overview")
    assert detail.status_code == 200
    assert "counts" in detail.json()


def test_message_domain_overview_newest_recency_matches_newest_message(client):
    _clear(client)
    p = _project(client)["id"]
    c = _conversation(client, p, initial_message="hello")["id"]
    future = utcnow() + timedelta(days=1)
    seeded = _seed_message(client, c, uuid4(), future, content="future message")

    body = _overview(client).json()
    assert body["newest_message_at"] == seeded.model_dump(mode="json")["created_at"]
    assert body["recent_messages"][0]["message_id"] == str(seeded.id)


def test_message_domain_overview_validation_errors(client):
    _clear(client)
    missing_conversation = _overview(client, conversation_id=uuid4())
    assert missing_conversation.status_code == 404
    assert missing_conversation.json()["error"]["code"] == "conversation_not_found"
    assert missing_conversation.headers["X-Request-ID"]

    missing_project = _overview(client, project_id=uuid4())
    assert missing_project.status_code == 404
    assert missing_project.json()["error"]["code"] == "project_not_found"

    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"conversation_id": "not-a-uuid"},
        {"project_id": "not-a-uuid"},
        {"role": "author"},
        {"role": "assistant", "recent_limit": 0},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
