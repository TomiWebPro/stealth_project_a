"""Authoritative workspace conversation-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {"conversations", "total", "by_role", "generated_at"}
_ROW_KEYS = {
    "conversation_id",
    "project_id",
    "project_name",
    "title",
    "created_by",
    "created_at",
    "updated_at",
    "message_count",
    "last_message_role",
    "last_message_excerpt",
    "counts",
}
_COUNT_KEYS = {"total", "by_role", "by_status"}
_ROLES = ["system", "user", "assistant", "tool"]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/conversations", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _conversation(client, project_id, *, updated_at=None, message_count=None):
    """Write a Conversation straight to the authoritative store."""
    from app.schemas.common import utcnow
    from app.schemas.conversation import Conversation
    from app.storage.base import Collections

    now = utcnow()
    conversation = Conversation(
        id=uuid4(),
        project_id=UUID(project_id),
        title=f"Chat {uuid4().hex[:6]}",
        created_by=uuid4(),
        created_at=now,
        updated_at=updated_at or now,
        message_count=message_count or 0,
    )
    client.app.state.store.put(
        Collections.CONVERSATIONS, str(conversation.id), conversation.model_dump(mode="json")
    )
    return conversation


def _message(client, conversation_id, role="user", *, created_at=None, content="hello world"):
    """Write a Message straight to the authoritative store with deterministic timing."""
    from app.schemas.common import utcnow
    from app.schemas.conversation import Message
    from app.storage.base import Collections

    message = Message(
        id=uuid4(),
        conversation_id=UUID(str(conversation_id)),
        role=role,
        content=content,
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.MESSAGES, str(message.id), message.model_dump(mode="json")
    )
    return message


def test_workspace_conversations_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["conversations"] == []
    assert body["total"] == 0
    assert body["by_role"] == [{"role": role, "count": 0} for role in _ROLES]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_conversations_rows_agree_with_single_conversation_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    conversation = _conversation(client, project["id"])
    _message(client, conversation.id, role="user", content="first note")
    _message(client, conversation.id, role="assistant", content="the answer")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["conversations"]) == 1
    row = body["conversations"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/conversations/{conversation.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert row["last_message_role"] == "assistant"
    assert row["last_message_excerpt"] == "the answer"
    assert row["project_name"] == "Alpha"
    assert row["counts"]["total"] == 2


def test_workspace_conversations_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    fixed_time = "2026-01-01T00:00:00+00:00"
    ids = [
        str(_conversation(client, project["id"], updated_at=fixed_time).id)
        for _ in range(4)
    ]

    rows = _board(client).json()["conversations"]
    assert [row["conversation_id"] for row in rows] == [
        row["conversation_id"]
        for row in sorted(
            rows,
            key=lambda row: (row["updated_at"], str(row["conversation_id"])),
            reverse=True,
        )
    ]
    assert {row["conversation_id"] for row in rows} == set(ids)


def test_workspace_conversations_role_filter_scopes_breakdown(client):
    _clear(client)
    project = _project(client, "Alpha")
    user_chat = _conversation(client, project["id"])
    assistant_chat = _conversation(client, project["id"])
    _message(client, user_chat.id, role="user")
    _message(client, assistant_chat.id, role="assistant")
    empty_chat = _conversation(client, project["id"])

    all_body = _board(client).json()
    assert all_body["total"] == 3
    role_counts = {bucket["role"]: bucket["count"] for bucket in all_body["by_role"]}
    assert role_counts["user"] == 1
    assert role_counts["assistant"] == 1
    # The empty conversation carries no last-message role, so bucket sum < total.
    assert sum(role_counts.values()) == 2

    filtered = _board(client, role="user").json()
    assert filtered["total"] == 1
    assert [row["conversation_id"] for row in filtered["conversations"]] == [
        str(user_chat.id)
    ]
    assert {bucket["role"]: bucket["count"] for bucket in filtered["by_role"]}["assistant"] == 0
    assert sum(bucket["count"] for bucket in filtered["by_role"]) == 1
    assert empty_chat.id != user_chat.id


def test_workspace_conversations_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_chat = _conversation(client, alpha["id"])
    _message(client, alpha_chat.id, role="user")
    _conversation(client, beta["id"])

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["conversation_id"] for row in body["conversations"]] == [
        str(alpha_chat.id)
    ]
    assert body["conversations"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_role"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_conversations_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    for _ in range(4):
        conversation = _conversation(client, project["id"])
        _message(client, conversation.id, role="user")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["conversations"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_role"]) == 4


def test_workspace_conversations_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"role": "narrator"}, {"project_id": "not-a-uuid"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_conversations_breakdown_agrees_with_feed_last_roles(client):
    _clear(client)
    project = _project(client, "Alpha")
    for role in ("user", "assistant", "user"):
        conversation = _conversation(client, project["id"])
        _message(client, conversation.id, role=role)

    board = _board(client).json()
    feed = client.get(f"{PREFIX}/conversations/feed").json()
    assert board["total"] == feed["total"]
    board_roles = sorted(
        (item["conversation_id"], item["last_message_role"])
        for item in board["conversations"]
    )
    feed_roles = sorted(
        (item["conversation_id"], item["last_message_role"]) for item in feed["items"]
    )
    assert board_roles == feed_roles
