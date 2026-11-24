"""Authoritative workspace message-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_ROLES = ("system", "user", "assistant", "tool")
_KEYS = {"messages", "total", "by_role", "generated_at"}
_ROW_KEYS = {
    "message_id",
    "conversation_id",
    "conversation_title",
    "project_id",
    "project_name",
    "role",
    "content",
    "status",
    "position",
    "attachments",
    "operation_id",
    "created_at",
    "counts",
}
_COUNT_KEYS = {"total", "by_role", "by_status"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/messages", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _conversation(client, project_id, title="Chat", initial_message="hello"):
    created = client.post(
        f"{PREFIX}/projects/{project_id}/conversations",
        json={"title": title, "initial_message": initial_message},
    )
    assert created.status_code == 201, created.text
    return created.json()


def _message(client, conversation_id, role="user", content="hi"):
    created = client.post(
        f"{PREFIX}/conversations/{conversation_id}/messages",
        json={"role": role, "content": content},
    )
    assert created.status_code == 201, created.text
    return created.json()


def _populate(client):
    """Create one conversation with a user/assistant/user message chain in a project."""
    alpha = _project(client, "Alpha")
    chat = _conversation(client, alpha["id"], title="Alpha Chat")
    first = client.get(
        f"{PREFIX}/conversations/{chat['id']}/messages"
    ).json()[0]
    second = _message(client, chat["id"], role="assistant", content="reply")
    third = _message(client, chat["id"], role="user", content="thanks")
    return alpha, chat, first, second, third


def test_workspace_messages_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["messages"] == []
    assert body["total"] == 0
    assert [bucket["role"] for bucket in body["by_role"]] == list(_ROLES)
    assert all(bucket["count"] == 0 for bucket in body["by_role"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_messages_rows_agree_with_single_message_overview(client):
    _clear(client)
    _populate(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 3
    assert len(body["messages"]) == 3
    for row in body["messages"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
        overview = client.get(
            f"{PREFIX}/conversations/{row['conversation_id']}"
            f"/messages/{row['message_id']}/overview",
            params={"recent_limit": 1},
        ).json()
        for key in _ROW_KEYS:
            assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_messages_newest_first_with_unique_rows(client):
    _clear(client)
    _populate(client)

    body = _board(client).json()
    timestamps = [row["created_at"] for row in body["messages"]]
    assert timestamps == sorted(timestamps, reverse=True)
    assert len({row["message_id"] for row in body["messages"]}) == body["total"] == 3


def test_workspace_messages_by_role_agrees_with_stats(client):
    _clear(client)
    _populate(client)

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/messages/stats").json()
    assert body["total"] == stats["total"] == 3
    assert body["by_role"] == stats["by_role"]
    assert {bucket["role"]: bucket["count"] for bucket in body["by_role"]} == {
        "system": 0,
        "user": 2,
        "assistant": 1,
        "tool": 0,
    }
    assert sum(bucket["count"] for bucket in body["by_role"]) == body["total"]


def test_workspace_messages_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    _conversation(client, alpha["id"], title="Alpha Chat")
    _conversation(client, beta["id"], title="Beta Chat")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [(row["conversation_title"], row["project_name"]) for row in body["messages"]] == [
        ("Alpha Chat", "Alpha")
    ]

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_messages_role_filter_narrows_scope(client):
    _clear(client)
    _populate(client)

    response = _board(client, role="assistant")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert [row["role"] for row in body["messages"]] == ["assistant"]
    assert {bucket["role"]: bucket["count"] for bucket in body["by_role"]} == {
        "system": 0,
        "user": 0,
        "assistant": 1,
        "tool": 0,
    }
    assert sum(bucket["count"] for bucket in body["by_role"]) == body["total"]


def test_workspace_messages_limit_bounds_page_only(client):
    _clear(client)
    _populate(client)

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["messages"]) == 2
    assert body["total"] == 3
    assert sum(bucket["count"] for bucket in body["by_role"]) == 3


def test_workspace_messages_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"role": "not-a-role"},
        {"project_id": "not-a-uuid"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
