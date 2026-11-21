"""Authoritative message feed contracts.

``GET /conversations/{id}/messages`` answers "what was said in one conversation"
and ``GET /conversations/{id}/messages/{id}/overview`` describes one message; the
workspace has no bounded, newest-first view of messages across conversations.
``GET /messages/feed`` fills that gap: a browsable feed of the most recent messages
with their conversation/project context, joined fresh from the authoritative
stores.

Everything is computed on every call from the ``MESSAGES``, ``CONVERSATIONS`` and
``PROJECTS`` collections — the same stores the conversation routers read and
write (no second index to drift). Messages whose parent conversation is missing
are skipped so the feed never exposes a dangling conversation reference; a
conversation whose project is missing keeps a stable "Unknown project" display
name (matching ``/conversations/feed``). Ordering is a deterministic
``(created_at, message_id)`` newest-first tie-break so the wire shape is
byte-for-byte identical across both storage adapters. ``total`` counts every
message in scope before the ``limit`` page. Optional ``conversation_id`` and
``project_id`` scopes narrow the same derivation (unknown-but-well-formed ids use
the shared 404 envelope, an invalid ``role`` filter or ``limit`` the shared 422
envelope at the router).

Mirrors ``frontend/src/types/messageFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .conversation import MessageRole, MessageStatus


class MessageFeedItem(ContractModel):
    """One message projected from the authoritative conversation stores."""

    message_id: UUID
    conversation_id: UUID
    conversation_title: NonEmptyStr
    project_id: UUID
    project_name: str
    role: MessageRole
    status: MessageStatus
    content_preview: str
    attachment_count: int = Field(ge=0)
    operation_id: str | None = None
    created_at: Timestamp


class MessageFeed(ContractModel):
    """A bounded, newest-first page of messages with a whole-scope total.

    ``total`` counts every message in scope before paging. ``items`` holds at
    most ``limit`` entries ordered by descending ``created_at`` with a stable
    message-id tie-break.
    """

    items: list[MessageFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "MessageFeed",
    "MessageFeedItem",
]
