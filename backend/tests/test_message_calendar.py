"""Authoritative message calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.auth import Project
from app.schemas.conversation import Conversation, Message
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_messages",
    "by_role",
    "newest_message_at",
    "generated_at",
}
_ROLES = ["system", "user", "assistant", "tool"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_1_EARLY = datetime(2026, 11, 20, 8, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/messages/calendar", params=params)


def _put(client, collection, key, model):
    client.app.state.store.put(collection, key, model.model_dump(mode="json"))
    return model


def _project(client, *, name="Calendar Project"):
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        created_by=uuid4(),
        created_at=_DAY_1,
        updated_at=_DAY_1,
    )
    return _put(client, Collections.PROJECTS, str(project.id), project)


def _conversation(client, project_id, *, title="Chat"):
    conversation = Conversation(
        id=uuid4(),
        project_id=project_id,
        title=title,
        created_by=uuid4(),
        created_at=_DAY_1,
        updated_at=_DAY_1,
        message_count=0,
    )
    return _put(client, Collections.CONVERSATIONS, str(conversation.id), conversation)


def _message(client, conversation_id, role, created_at, *, content="hello"):
    message = Message(
        id=uuid4(),
        conversation_id=conversation_id,
        role=role,
        content=content,
        created_at=created_at,
    )
    return _put(client, Collections.MESSAGES, str(message.id), message)


def _counts(entries):
    return [(entry["role"], entry["count"]) for entry in entries]


def test_message_calendar_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_messages"] == 0
    assert _counts(body["by_role"]) == [(role, 0) for role in _ROLES]
    assert body["newest_message_at"] is None
    assert body["generated_at"]


def test_message_calendar_groups_by_day_and_derives_totals(client):
    client.app.state.store.clear()
    project = _project(client)
    conversation = _conversation(client, project.id)
    # Day 1: two messages (user + assistant). Day 2: one tool message.
    _message(client, conversation.id, "user", _DAY_1)
    _message(client, conversation.id, "assistant", _DAY_1_EARLY)
    _message(client, conversation.id, "tool", _DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_role"}
    assert _counts(body["days"][0]["by_role"]) == [
        (role, 1 if role in ("user", "assistant") else 0) for role in _ROLES
    ]
    assert _counts(body["days"][1]["by_role"]) == [
        (role, 1 if role == "tool" else 0) for role in _ROLES
    ]
    assert body["total"] == 2
    assert body["total_messages"] == 3
    assert _counts(body["by_role"]) == [
        (role, 1 if role in ("user", "assistant", "tool") else 0) for role in _ROLES
    ]
    assert body["newest_message_at"] == _DAY_1.isoformat().replace("+00:00", "Z")

    # Calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/messages/feed").json()
    stats = client.get(f"{PREFIX}/messages/stats").json()
    assert body["total_messages"] == feed["total"] == stats["total"] == 3
    assert body["newest_message_at"] == feed["items"][0]["created_at"]


def test_message_calendar_role_filter_narrows_the_breakdown(client):
    client.app.state.store.clear()
    project = _project(client)
    conversation = _conversation(client, project.id)
    _message(client, conversation.id, "user", _DAY_1)
    _message(client, conversation.id, "assistant", _DAY_1)

    body = _calendar(client, role="user").json()
    assert body["total_messages"] == 1
    assert body["total"] == 1
    assert body["days"][0]["count"] == 1
    assert _counts(body["by_role"]) == [(role, 1 if role == "user" else 0) for role in _ROLES]


def test_message_calendar_project_and_conversation_scope(client):
    client.app.state.store.clear()
    first = _project(client, name="First")
    second = _project(client, name="Second")
    first_chat = _conversation(client, first.id)
    second_chat = _conversation(client, second.id)
    _message(client, first_chat.id, "user", _DAY_1)
    _message(client, second_chat.id, "assistant", _DAY_2)

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_messages"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _counts(body["by_role"]) == [(role, 1 if role == "user" else 0) for role in _ROLES]

    chat_scoped = _calendar(client, conversation_id=str(second_chat.id)).json()
    assert chat_scoped["total_messages"] == 1
    assert [day["date"] for day in chat_scoped["days"]] == ["2026-11-19"]

    unknown_project = _calendar(client, project_id=str(uuid4()))
    assert unknown_project.status_code == 404
    assert unknown_project.json()["error"]["code"] == "project_not_found"
    assert unknown_project.headers["X-Request-ID"]

    unknown_chat = _calendar(client, conversation_id=str(uuid4()))
    assert unknown_chat.status_code == 404
    assert unknown_chat.json()["error"]["code"] == "conversation_not_found"


def test_message_calendar_limit_bounds_active_days_not_totals(client):
    client.app.state.store.clear()
    project = _project(client)
    conversation = _conversation(client, project.id)
    _message(client, conversation.id, "user", _DAY_1)
    _message(client, conversation.id, "assistant", _DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_messages"] == 2
    assert _counts(body["by_role"]) == [
        (role, 1 if role in ("user", "assistant") else 0) for role in _ROLES
    ]


def test_message_calendar_is_derived_live_from_the_store(client):
    client.app.state.store.clear()
    project = _project(client)
    conversation = _conversation(client, project.id)
    message = _message(client, conversation.id, "user", _DAY_1)
    assert _calendar(client).json()["total_messages"] == 1

    client.app.state.store.delete(Collections.MESSAGES, str(message.id))
    assert _calendar(client).json()["total_messages"] == 0


def test_message_calendar_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
        {"conversation_id": "not-a-uuid"},
        {"role": "not-a-role"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
