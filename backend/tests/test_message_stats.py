"""Authoritative message statistics endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from app.schemas.conversation import AttachmentRef, Conversation, Message
from app.storage.base import Collections

from .conftest import PREFIX

_STAT_KEYS = {
    "total",
    "total_conversations",
    "total_projects",
    "by_role",
    "by_status",
    "by_conversation",
    "total_attachments",
    "average_content_length",
    "newest_message_at",
    "generated_at",
}
_ROLES = ("system", "user", "assistant", "tool")
_STATUSES = ("pending", "streaming", "complete", "error")
_FIXED_TS = datetime(2026, 1, 1, tzinfo=timezone.utc)


def _stats(client, **params):
    return client.get(f"{PREFIX}/messages/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Message Stats Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _seed_conversation(client, conversation_id, project_id, title="Seeded chat"):
    conversation = Conversation(
        id=conversation_id,
        project_id=project_id,
        title=title,
        created_by=uuid4(),
        created_at=_FIXED_TS,
        updated_at=_FIXED_TS,
    )
    client.app.state.store.put(
        Collections.CONVERSATIONS,
        str(conversation.id),
        conversation.model_dump(mode="json"),
    )
    return conversation


def _seed_message(
    client,
    conversation_id,
    created_at,
    *,
    role="user",
    status="complete",
    content="hi",
    attachments=None,
):
    message = Message(
        id=uuid4(),
        conversation_id=conversation_id,
        role=role,
        content=content,
        status=status,
        attachments=attachments or [],
        created_at=created_at,
    )
    client.app.state.store.put(
        Collections.MESSAGES,
        str(message.id),
        message.model_dump(mode="json"),
    )
    return message


def _roles(body):
    return {row["role"]: row["count"] for row in body["by_role"]}


def _statuses(body):
    return {row["status"]: row["count"] for row in body["by_status"]}


def _seed_four(client):
    """Seed two projects, three conversations and four messages; return ids."""
    p1 = uuid4()
    p2 = uuid4()
    for project_id, name in ((p1, "Alpha"), (p2, "Beta")):
        client.app.state.store.put(
            Collections.PROJECTS,
            str(project_id),
            {
                "id": str(project_id),
                "name": name,
                "description": None,
                "archived": False,
                "org_id": str(uuid4()),
                "created_by": str(uuid4()),
                "created_at": _FIXED_TS.isoformat(),
                "updated_at": _FIXED_TS.isoformat(),
            },
        )
    c1, c2, c3 = uuid4(), uuid4(), uuid4()
    _seed_conversation(client, c1, p1, "Chat one")
    _seed_conversation(client, c2, p1, "Chat two")
    _seed_conversation(client, c3, p2, "Chat three")
    m1 = _seed_message(client, c1, _FIXED_TS, role="user", status="complete", content="abcd")
    m2 = _seed_message(
        client,
        c1,
        _FIXED_TS + timedelta(days=1),
        role="assistant",
        status="complete",
        content="hello world",
        attachments=[AttachmentRef(asset_id=uuid4())],
    )
    m3 = _seed_message(
        client,
        c2,
        _FIXED_TS + timedelta(days=2),
        role="user",
        status="pending",
        content="xy",
        attachments=[AttachmentRef(asset_id=uuid4()), AttachmentRef(asset_id=uuid4())],
    )
    _seed_message(client, c3, _FIXED_TS, role="tool", status="error", content="z")
    return p1, p2, c1, c2, c3, m1, m2, m3


def test_message_stats_empty_workspace_is_zero_filled(client):
    _clear(client)

    response = _stats(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]
    body = response.json()
    assert set(body) == _STAT_KEYS
    assert body["total"] == 0
    assert body["total_conversations"] == 0
    assert body["total_projects"] == 0
    assert [row["role"] for row in body["by_role"]] == list(_ROLES)
    assert [row["status"] for row in body["by_status"]] == list(_STATUSES)
    assert all(row["count"] == 0 for row in body["by_role"])
    assert all(row["count"] == 0 for row in body["by_status"])
    assert body["by_conversation"] == []
    assert body["total_attachments"] == 0
    assert body["average_content_length"] == 0.0
    assert body["newest_message_at"] is None
    assert body["generated_at"]


def test_message_stats_derives_breakdowns(client):
    _clear(client)
    p1, p2, c1, c2, c3, m1, m2, m3 = _seed_four(client)

    response = _stats(client)
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 4
    assert body["total_conversations"] == 3
    assert body["total_projects"] == 2
    assert _roles(body) == {"system": 0, "user": 2, "assistant": 1, "tool": 1}
    assert _statuses(body) == {"pending": 1, "streaming": 0, "complete": 2, "error": 1}
    assert sum(row["count"] for row in body["by_role"]) == body["total"]
    assert sum(row["count"] for row in body["by_status"]) == body["total"]

    # Sorted by descending count then conversation id.
    assert [(row["conversation_id"], row["count"]) for row in body["by_conversation"]] == [
        (str(c1), 2),
        *sorted([(str(c2), 1), (str(c3), 1)], key=lambda pair: (-pair[1], pair[0])),
    ]
    assert {row["conversation_id"]: row["conversation_title"] for row in body["by_conversation"]}[
        str(c1)
    ] == "Chat one"

    assert body["total_attachments"] == 3
    assert body["average_content_length"] == 4.5
    assert body["newest_message_at"] == m3.created_at.isoformat().replace("+00:00", "Z")


def test_message_stats_conversation_scope(client):
    _clear(client)
    _, _, c1, _, _, _, _, _ = _seed_four(client)

    response = _stats(client, conversation_id=str(c1))
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert body["total_conversations"] == 1
    assert body["total_projects"] == 1
    assert [row["conversation_id"] for row in body["by_conversation"]] == [str(c1)]
    assert body["by_conversation"][0]["count"] == 2


def test_message_stats_project_scope(client):
    _clear(client)
    p1, _, c1, c2, _, _, _, _ = _seed_four(client)

    response = _stats(client, project_id=str(p1))
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert body["total_conversations"] == 2
    assert body["total_projects"] == 1
    assert {row["conversation_id"] for row in body["by_conversation"]} == {str(c1), str(c2)}


def test_message_stats_role_and_status_filters(client):
    _clear(client)
    _seed_four(client)

    role = _stats(client, role="user")
    assert role.status_code == 200
    assert role.json()["total"] == 2
    assert _roles(role.json())["user"] == 2

    status = _stats(client, status="complete")
    assert status.status_code == 200
    assert status.json()["total"] == 2
    assert _statuses(status.json())["complete"] == 2

    combined = _stats(client, role="assistant", status="complete")
    assert combined.status_code == 200
    assert combined.json()["total"] == 1


def test_message_stats_unknown_ids_use_404_envelope(client):
    _clear(client)

    missing_conversation = _stats(client, conversation_id=str(uuid4()))
    assert missing_conversation.status_code == 404
    assert missing_conversation.json()["error"]["code"] == "conversation_not_found"
    assert missing_conversation.json()["error"]["request_id"] == missing_conversation.headers[
        "X-Request-ID"
    ]

    missing_project = _stats(client, project_id=str(uuid4()))
    assert missing_project.status_code == 404
    assert missing_project.json()["error"]["code"] == "project_not_found"


def test_message_stats_invalid_inputs_use_422_envelope(client):
    _clear(client)

    for params in (
        {"conversation_id": "not-a-uuid"},
        {"project_id": "not-a-uuid"},
        {"role": "author"},
        {"status": "done"},
    ):
        response = _stats(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]


def test_message_stats_skips_orphan_messages(client):
    _clear(client)
    # A message with no parent conversation must not be attributed.
    _seed_message(client, uuid4(), _FIXED_TS, role="user", content="orphan")
    # A real conversation with no messages keeps the snapshot at zero.
    _seed_conversation(client, uuid4(), uuid4())

    response = _stats(client)
    assert response.status_code == 200
    assert response.json()["total"] == 0
    assert response.json()["by_conversation"] == []


def test_message_stats_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)
    conversation = _seed_conversation(client, uuid4(), project["id"])

    assert _stats(client).json()["total"] == 0
    _seed_message(client, conversation.id, _FIXED_TS, role="user", content="fresh")
    assert _stats(client).json()["total"] == 1
