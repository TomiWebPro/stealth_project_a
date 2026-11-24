"""Authoritative workspace message-board contracts.

``GET /messages/feed`` gives a newest-first stream of conversation messages and
``GET /conversations/{conversation_id}/messages/{message_id}/overview`` gives one
message's identity, conversation/project context and conversation-wide counts. A
management table needs the per-message view of *every* message in one bounded
page; requesting those views one by one would be an N+1 round-trip risk and could
read them at different times. This snapshot fills that gap: one filterable,
newest-first page of per-message rows, each reusing the canonical single-message
overview derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative message/conversation/project
stores on every call: there is no second index to maintain and removing the router
leaves no collection behind. ``total`` and the zero-filled ``by_role`` breakdown
describe the whole filtered scope and are never bounded by ``limit``; only
``messages`` is a bounded page. ``by_role`` is zero-filled over every canonical
message role using the same ``RoleMessageCount`` wire shape ``/messages/stats``
uses, so the breakdown agrees with that snapshot.

Mirrors ``frontend/src/types/workspaceMessages.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .conversation import AttachmentRef, MessageRole, MessageStatus
from .conversation_stats import RoleMessageCount
from .message_overview import MessageOverviewCounts


class WorkspaceMessageRow(ContractModel):
    """One conversation message in the workspace board, derived from authoritative stores."""

    message_id: UUID
    conversation_id: UUID
    conversation_title: NonEmptyStr
    project_id: UUID
    project_name: str
    role: MessageRole
    content: str
    status: MessageStatus
    position: int = Field(ge=1)
    attachments: list[AttachmentRef] = Field(default_factory=list)
    operation_id: str | None = None
    created_at: Timestamp
    counts: MessageOverviewCounts


class WorkspaceMessageBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-message snapshots.

    ``total`` and ``by_role`` describe the whole filtered scope (after the optional
    role/project filters) and agree with ``/messages/stats`` for the same scope;
    only ``messages`` is narrowed by ``limit``. The breakdown is zero-filled over
    every canonical message role.
    """

    messages: list[WorkspaceMessageRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceMessageBoard", "WorkspaceMessageRow"]
