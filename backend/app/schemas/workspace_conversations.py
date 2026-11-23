"""Authoritative workspace conversation-board contracts.

``GET /conversations/feed`` gives a newest-first stream of conversations and
``GET /conversations/{id}/overview`` gives one conversation's identity/counts.
A management table needs the per-conversation view of *every* conversation in one
bounded page; requesting those views one by one would be an N+1 round-trip risk
and could read them at different times. This snapshot fills that gap: one
filterable, newest-first page of per-conversation rows, each reusing the canonical
single-conversation overview derivation so the board cannot drift from
``/conversations/{id}/overview``.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. ``total`` and the zero-filled ``by_role`` breakdown describe the whole
filtered scope and are never bounded by ``limit``; only ``conversations`` is a
bounded page. ``by_role`` buckets conversations by their last-message role over
the canonical ``MessageRole`` order, matching ``/conversations/stats``; an empty
conversation has no last-message role and contributes to no bucket.

Mirrors ``frontend/src/types/workspaceConversations.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .conversation import MessageRole
from .conversation_overview import ConversationOverviewCounts
from .conversation_stats import RoleMessageCount


class WorkspaceConversationRow(ContractModel):
    """One conversation in the workspace board, derived from the authoritative stores."""

    conversation_id: UUID
    project_id: UUID
    project_name: str
    title: NonEmptyStr
    created_by: UUID
    created_at: Timestamp
    updated_at: Timestamp
    message_count: int = Field(ge=0)
    last_message_role: MessageRole | None = None
    last_message_excerpt: str | None = None
    counts: ConversationOverviewCounts


class WorkspaceConversationBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-conversation snapshots.

    ``total`` and ``by_role`` describe the whole filtered scope (after the
    optional role/project filters); only ``conversations`` is narrowed by
    ``limit``. The role breakdown is zero-filled over the canonical message role
    order and buckets each conversation by its most recent message role.
    """

    conversations: list[WorkspaceConversationRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceConversationBoard", "WorkspaceConversationRow"]
