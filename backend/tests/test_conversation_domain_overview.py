"""Authoritative conversation-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX
from .test_conversation_stats import _project, _seed_conversation

_KEYS = {
    "counts",
    "by_role",
    "by_status",
    "recent_conversations",
    "last_activity_at",
    "generated_at",
}
_COUNT_KEYS = {
    "total_conversations",
    "total_messages",
    "average_messages_per_conversation",
}
_ROLES = ["system", "user", "assistant", "tool"]
_STATUSES = ["pending", "streaming", "complete", "error"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/conversations/overview", params=params)


def test_conversation_domain_overview_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_conversations": 0,
        "total_messages": 0,
        "average_messages_per_conversation": 0.0,
    }
    assert [row["role"] for row in body["by_role"]] == _ROLES
    assert all(row["count"] == 0 for row in body["by_role"])
    assert [row["status"] for row in body["by_status"]] == _STATUSES
    assert all(row["count"] == 0 for row in body["by_status"])
    assert body["recent_conversations"] == []
    assert body["last_activity_at"] is None
    assert body["generated_at"]


def test_conversation_domain_overview_agrees_with_stats_and_feed(client):
    client.app.state.store.clear()
    from app.schemas.common import utcnow

    now = utcnow()
    p1 = _project(client, name="One")["id"]
    p2 = _project(client, name="Two")["id"]
    _seed_conversation(
        client,
        p1,
        messages=[
            {"role": "user", "content": "first question"},
            {"role": "assistant", "content": "first answer"},
        ],
        updated_at=now - timedelta(hours=1),
    )
    _seed_conversation(
        client,
        p2,
        messages=[{"role": "user", "content": "second question"}],
        updated_at=now,
    )

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/conversations/stats").json()
    feed = client.get(f"{PREFIX}/conversations/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /conversations/stats.
    assert body["counts"] == {
        "total_conversations": stats["total_conversations"],
        "total_messages": stats["total_messages"],
        "average_messages_per_conversation": stats["average_messages_per_conversation"],
    }
    assert body["counts"] == {
        "total_conversations": 2,
        "total_messages": 3,
        "average_messages_per_conversation": 1.5,
    }
    assert body["by_role"] == stats["by_role"]
    assert body["by_status"] == stats["by_status"]
    assert body["last_activity_at"] == stats["last_activity_at"]

    # recent_conversations is the bounded newest-first page from /conversations/feed.
    assert [item["conversation_id"] for item in body["recent_conversations"]] == [
        item["conversation_id"] for item in feed["items"][:1]
    ]
    assert set(body["recent_conversations"][0]) == set(feed["items"][0])


def test_conversation_domain_overview_project_scope_and_unknown_project_404(client):
    client.app.state.store.clear()
    p1 = _project(client, name="Scoped")["id"]
    p2 = _project(client, name="Other")["id"]
    _seed_conversation(client, p1, messages=[{"role": "user", "content": "a"}])
    _seed_conversation(client, p1, messages=[{"role": "user", "content": "b"}])
    _seed_conversation(client, p2, messages=[{"role": "user", "content": "c"}])

    scoped = _overview(client, project_id=p1)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"]["total_conversations"] == 2
    assert body["counts"]["total_messages"] == 2
    assert all(item["project_id"] == p1 for item in body["recent_conversations"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(
        f"{PREFIX}/conversations/stats", params={"project_id": p1}
    ).json()
    assert body["counts"] == {
        "total_conversations": stats["total_conversations"],
        "total_messages": stats["total_messages"],
        "average_messages_per_conversation": stats["average_messages_per_conversation"],
    }
    assert body["by_role"] == stats["by_role"]
    assert body["by_status"] == stats["by_status"]
    assert body["last_activity_at"] == stats["last_activity_at"]

    # Unknown project uses the shared 404 envelope.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_conversation_domain_overview_recent_limit_bounds_only_recent_page(client):
    client.app.state.store.clear()
    project = _project(client, name="Page")["id"]
    for idx in range(3):
        _seed_conversation(client, project, messages=[{"role": "user", "content": str(idx)}])

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_conversations"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_conversations"] == 3
    assert body["counts"]["total_messages"] == 3
    assert body["by_role"][1] == {"role": "user", "count": 3}


def test_conversation_domain_overview_is_derived_live_from_the_store(client):
    client.app.state.store.clear()

    first = _overview(client).json()
    assert first["counts"]["total_conversations"] == 0

    live = _seed_conversation(
        client, _project(client, name="Live")["id"], messages=[{"role": "user", "content": "hi"}]
    )
    second = _overview(client).json()
    assert second["counts"]["total_conversations"] == 1
    assert second["counts"]["total_messages"] == 1
    assert len(second["recent_conversations"]) == 1
    assert second["recent_conversations"][0]["conversation_id"] == str(live.id)
    assert second["last_activity_at"] == live.updated_at.isoformat().replace("+00:00", "Z")

    client.app.state.store.clear()
    after = _overview(client).json()
    assert after["counts"]["total_conversations"] == 0
    assert after["recent_conversations"] == []
    assert after["last_activity_at"] is None


def test_conversation_domain_overview_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
