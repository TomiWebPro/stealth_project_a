"""Authoritative message feed endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.conversation import AttachmentRef, Conversation, Message
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"items", "total", "generated_at"}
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
_FIXED_TS = datetime(2026, 1, 1, tzinfo=timezone.utc)


def _feed(client, **params):
    return client.get(f"{PREFIX}/messages/feed", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Message Feed Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _conversation(client, project_id, title="Chat", initial_message="hello"):
    response = client.post(
        f"{PREFIX}/projects/{project_id}/conversations",
        json={"title": title, "initial_message": initial_message},
    )
    assert response.status_code == 201
    return response.json()


def _message(client, conversation_id, role="user", content="hi", **extra):
    response = client.post(
        f"{PREFIX}/conversations/{conversation_id}/messages",
        json={"role": role, "content": content, **extra},
    )
    assert response.status_code == 201
    return response.json()


def _asset(client, project_id, name="Attachment"):
    response = client.post(
        f"{PREFIX}/assets/register",
        json={
            "project_id": project_id,
            "type": "image",
            "name": name,
            "storage": {
                "backend": "local",
                "key": f"Output/{name}.png",
                "size_bytes": 0,
                "content_type": "image/png",
            },
        },
    )
    assert response.status_code == 201
    return response.json()


def _seed_message(client, conversation_id, message_id, created_at, **extra):
    """Seed a message document directly so timestamps/tie-breaks are controllable."""
    message = Message(
        id=message_id,
        conversation_id=conversation_id,
        created_at=created_at,
        role=extra.pop("role", "user"),
        **extra,
    )
    client.app.state.store.put(
        Collections.MESSAGES,
        str(message.id),
        message.model_dump(mode="json"),
    )
    return message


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


def test_message_feed_empty_workspace_is_zero_filled(client):
    _clear(client)

    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["items"] == []
    assert body["total"] == 0
    assert body["generated_at"]


def test_message_feed_derives_joined_context_and_preview(client):
    _clear(client)
    project = _project(client, "Alpha Project")
    conversation = _conversation(client, project["id"], title="Design chat", initial_message="seed")

    asset = _asset(client, project["id"])
    _message(
        client,
        conversation["id"],
        role="assistant",
        content="  a   multiline\nmessage with   spaces  ",
        attachments=[{"asset_id": asset["id"], "role": "reference"}],
        operation_id="text-to-text",
    )

    body = _feed(client).json()
    assert body["total"] == 2  # initial seed message + the appended assistant message
    assert all(set(item) == _ITEM_KEYS for item in body["items"])

    assistant = next(item for item in body["items"] if item["role"] == "assistant")
    assert assistant["conversation_id"] == conversation["id"]
    assert assistant["conversation_title"] == "Design chat"
    assert assistant["project_id"] == project["id"]
    assert assistant["project_name"] == "Alpha Project"
    assert assistant["content_preview"] == "a multiline message with spaces"
    assert assistant["attachment_count"] == 1
    assert assistant["operation_id"] == "text-to-text"
    assert assistant["status"] == "complete"
    assert assistant["created_at"]


def test_message_feed_newest_first_with_message_id_tie_break(client):
    _clear(client)
    project = _project(client)
    conversation = _conversation(client, project["id"])
    conversation_id = conversation["id"]

    # Two messages share an identical timestamp: the descending message-id
    # tie-break decides their order. A third, older message sorts last.
    first_id, second_id = uuid4(), uuid4()
    _seed_message(client, conversation_id, first_id, _FIXED_TS, content="tied a")
    _seed_message(client, conversation_id, second_id, _FIXED_TS, content="tied b")
    _seed_message(
        client,
        conversation_id,
        uuid4(),
        datetime(2025, 1, 1, tzinfo=timezone.utc),
        content="older",
    )

    # The via-API seed message also exists with a live (later) timestamp.
    body = _feed(client).json()
    ordered = [item["content_preview"] for item in body["items"]]
    tied = [item["message_id"] for item in body["items"] if item["content_preview"].startswith("tied")]
    assert tied == sorted(tied, reverse=True)
    assert ordered[-1] == "older"
    # The API-created initial message has a later timestamp than the fixed ones.
    assert ordered[0] == "hello"


def test_message_feed_long_content_is_truncated(client):
    _clear(client)
    project = _project(client)
    conversation = _conversation(client, project["id"], initial_message=None)
    _message(client, conversation["id"], content="x" * 300)

    item = next(i for i in _feed(client).json()["items"] if i["role"] == "user")
    assert len(item["content_preview"]) == 161
    assert item["content_preview"].endswith("…")


def test_message_feed_conversation_scope_and_unknown_conversation(client):
    _clear(client)
    project = _project(client)
    c1 = _conversation(client, project["id"], title="One")
    c2 = _conversation(client, project["id"], title="Two")

    scoped = _feed(client, conversation_id=c1["id"]).json()
    assert scoped["total"] == 1
    assert scoped["items"][0]["conversation_title"] == "One"

    missing = _feed(client, conversation_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "conversation_not_found"
    assert missing.headers["X-Request-ID"]

    # Both conversations remain visible in the unscoped feed.
    assert _feed(client).json()["total"] == 2
    assert c2["id"]


def test_message_feed_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "P1")
    p2 = _project(client, "P2")
    _conversation(client, p1["id"], title="In P1")
    _conversation(client, p2["id"], title="In P2")

    scoped = _feed(client, project_id=p1["id"]).json()
    assert scoped["total"] == 1
    assert scoped["items"][0]["project_name"] == "P1"

    missing = _feed(client, project_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_message_feed_role_filter(client):
    _clear(client)
    project = _project(client)
    conversation = _conversation(client, project["id"])
    _message(client, conversation["id"], role="assistant", content="reply")

    users = _feed(client, role="user").json()
    assert users["total"] == 1
    assert all(item["role"] == "user" for item in users["items"])

    assistants = _feed(client, role="assistant").json()
    assert assistants["total"] == 1
    assert assistants["items"][0]["role"] == "assistant"

    tools = _feed(client, role="tool").json()
    assert tools["total"] == 0
    assert tools["items"] == []


def test_message_feed_limit_bounds_page_but_not_total(client):
    _clear(client)
    project = _project(client)
    conversation = _conversation(client, project["id"])
    _message(client, conversation["id"], role="assistant", content="one")
    _message(client, conversation["id"], role="assistant", content="two")

    full = _feed(client).json()
    assert full["total"] == 3
    assert len(full["items"]) == 3

    paged = _feed(client, limit=2).json()
    assert paged["total"] == 3
    assert len(paged["items"]) == 2


def test_message_feed_skips_orphans_and_uses_unknown_project_fallback(client):
    _clear(client)
    orphan_conversation = uuid4()
    _seed_message(client, orphan_conversation, uuid4(), _FIXED_TS, content="orphan")

    # Conversation whose project is missing keeps a stable fallback name.
    ghost_project = uuid4()
    conversation = uuid4()
    _seed_conversation(client, conversation, ghost_project)
    _seed_message(client, conversation, uuid4(), _FIXED_TS, content="kept")

    body = _feed(client).json()
    assert body["total"] == 1
    item = body["items"][0]
    assert item["content_preview"] == "kept"
    assert item["project_id"] == str(ghost_project)
    assert item["project_name"] == "Unknown project"


def test_message_feed_validation_envelopes(client):
    _clear(client)

    for params in (
        {"conversation_id": "not-a-uuid"},
        {"project_id": "not-a-uuid"},
        {"role": "author"},
        {"limit": 0},
        {"limit": 201},
    ):
        response = _feed(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]


def test_message_feed_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)

    assert _feed(client).json()["total"] == 0

    conversation = _conversation(client, project["id"], title="Live chat")
    after_create = _feed(client).json()
    assert after_create["total"] == 1
    assert after_create["items"][0]["conversation_title"] == "Live chat"

    _message(client, conversation["id"], role="assistant", content="a reply")
    after_reply = _feed(client).json()
    assert after_reply["total"] == 2
    assert {item["role"] for item in after_reply["items"]} == {"user", "assistant"}
