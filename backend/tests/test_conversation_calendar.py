"""Authoritative conversation calendar endpoint tests (success + failure paths)."""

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
    "total_conversations",
    "by_role",
    "newest_conversation_at",
    "generated_at",
}
_ROLES = ["system", "user", "assistant", "tool"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/conversations/calendar", params=params)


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


def _conversation(client, project_id, *, title="Thread", role=None, created_at=None):
    now = created_at or _DAY_1
    conversation = Conversation(
        id=uuid4(),
        project_id=project_id,
        title=title,
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
        message_count=1 if role is not None else 0,
    )
    _put(client, Collections.CONVERSATIONS, str(conversation.id), conversation)
    if role is not None:
        message = Message(
            id=uuid4(),
            conversation_id=conversation.id,
            role=role,
            content=f"A {role} message",
            created_at=now,
        )
        _put(client, Collections.MESSAGES, str(message.id), message)
    return conversation


def _counts(entries):
    return [(entry["role"], entry["count"]) for entry in entries]


def test_conversation_calendar_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_conversations"] == 0
    assert _counts(body["by_role"]) == [(role, 0) for role in _ROLES]
    assert body["newest_conversation_at"] is None
    assert body["generated_at"]


def test_conversation_calendar_groups_by_day_and_derives_totals(client):
    client.app.state.store.clear()
    project = _project(client)
    # Day 1: one user-led + one assistant-led thread. Day 2: one tool-led thread.
    _conversation(client, project.id, title="User thread", role="user", created_at=_DAY_1)
    _conversation(client, project.id, title="Assistant thread", role="assistant", created_at=_DAY_1)
    _conversation(client, project.id, title="Tool thread", role="tool", created_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_role"}
    assert _counts(body["days"][0]["by_role"]) == [(role, 0 if role in ("system", "tool") else 1) for role in _ROLES]
    assert _counts(body["days"][1]["by_role"]) == [(role, 1 if role == "tool" else 0) for role in _ROLES]
    assert body["total"] == 2
    assert body["total_conversations"] == 3
    assert _counts(body["by_role"]) == [(role, 1 if role in ("user", "assistant", "tool") else 0) for role in _ROLES]
    assert body["newest_conversation_at"] == _DAY_1.isoformat().replace("+00:00", "Z")

    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/conversations/feed").json()
    stats = client.get(f"{PREFIX}/conversations/stats").json()
    assert body["total_conversations"] == feed["total"] == stats["total_conversations"] == 3
    assert body["newest_conversation_at"] == feed["items"][0]["created_at"] == stats["last_activity_at"]


def test_conversation_calendar_empty_conversation_counts_without_a_role(client):
    client.app.state.store.clear()
    project = _project(client)
    _conversation(client, project.id, title="Untitled thread", role=None)

    body = _calendar(client).json()
    assert body["total"] == 1
    assert body["total_conversations"] == 1
    assert body["days"][0]["count"] == 1
    # An empty thread has no last-message role, so it contributes to count only.
    assert _counts(body["days"][0]["by_role"]) == [(role, 0) for role in _ROLES]
    assert _counts(body["by_role"]) == [(role, 0) for role in _ROLES]


def test_conversation_calendar_project_scope_and_unknown_project(client):
    client.app.state.store.clear()
    first = _project(client, name="First")
    second = _project(client, name="Second")
    _conversation(client, first.id, role="user", created_at=_DAY_1)
    _conversation(client, second.id, role="assistant", created_at=_DAY_2)

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_conversations"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _counts(body["by_role"]) == [(role, 1 if role == "user" else 0) for role in _ROLES]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_conversation_calendar_limit_bounds_active_days_not_totals(client):
    client.app.state.store.clear()
    project = _project(client)
    _conversation(client, project.id, role="user", created_at=_DAY_1)
    _conversation(client, project.id, role="assistant", created_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_conversations"] == 2
    assert _counts(body["by_role"]) == [(role, 1 if role in ("user", "assistant") else 0) for role in _ROLES]


def test_conversation_calendar_is_derived_live_from_the_store(client):
    client.app.state.store.clear()
    project = _project(client)
    conversation = _conversation(client, project.id, role="user", created_at=_DAY_1)
    assert _calendar(client).json()["total_conversations"] == 1

    client.app.state.store.delete(Collections.CONVERSATIONS, str(conversation.id))
    assert _calendar(client).json()["total_conversations"] == 0


def test_conversation_calendar_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
