"""Authoritative message statistics contracts.

``GET /conversations/stats`` aggregates conversations and messages at the
conversation level, but there is no message-level snapshot that can be scoped to
one conversation/project/role/status. This fills that gap: a bounded-free view of
the authoritative ``MESSAGES`` collection joined to its parent conversations for
project attribution, with the same zero-filled role/status buckets so the two
views cannot disagree.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to drift and removing the router leaves no collection behind.
``by_conversation`` is sorted by descending message count then conversation id,
so ordering is deterministic across the in-memory and SQLite adapters.

Mirrors ``frontend/src/types/messageStats.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .conversation_stats import RoleMessageCount, StatusMessageCount


class ConversationMessageCount(ContractModel):
    """Message count for one conversation represented in the current scope."""

    conversation_id: UUID
    conversation_title: str
    count: int = Field(ge=0)


class MessageStats(ContractModel):
    """Message metrics derived from the authoritative message/conversation stores.

    ``by_role`` and ``by_status`` are zero-filled over every canonical message
    role/status so a UI can read a bucket without guarding for a missing key and
    their sums always equal ``total``. ``by_conversation`` lists every
    conversation represented by a message in scope. Counts are unbounded and the
    ``total``/``by_*``/``average``/``newest`` signals are never narrowed by a page.
    """

    total: int = Field(ge=0)
    total_conversations: int = Field(ge=0)
    total_projects: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    by_status: list[StatusMessageCount] = Field(default_factory=list)
    by_conversation: list[ConversationMessageCount] = Field(default_factory=list)
    total_attachments: int = Field(ge=0)
    average_content_length: float = Field(ge=0.0, default=0.0)
    newest_message_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["MessageStats", "ConversationMessageCount"]
