"""Authoritative message-domain overview contracts.

The messages UX needs one compact snapshot combining the aggregate view
``GET /messages/stats`` computes with the newest-first rows ``GET /messages/feed``
projects. Requesting those separately means two round trips and a chance of
reading them at different times; deriving the combined view on the backend —
where the authoritative message/conversation/project stores live — keeps every
client reading the same numbers.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to drift and removing the router leaves no collection behind.
The counts, zero-filled role/status breakdowns, per-conversation activity and
recency signal always describe the whole filtered scope and are never bounded by
``recent_limit``; only ``recent_messages`` is a bounded newest-first page.
Orphan messages (no parent conversation) are excluded exactly as ``/messages``
does. Optional ``conversation_id``/``project_id``/``role`` filters narrow the same
derivation in both source views (an unknown conversation/project uses the shared
404 envelope, an invalid role uses the shared 422 envelope).

Mirrored in ``frontend/src/types/messageDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .conversation_stats import RoleMessageCount, StatusMessageCount
from .message_feed import MessageFeedItem
from .message_stats import ConversationMessageCount


class MessageDomainOverviewCounts(ContractModel):
    """Whole-scope message totals derived from the authoritative stores."""

    total: int = Field(ge=0)
    total_conversations: int = Field(ge=0)
    total_projects: int = Field(ge=0)
    total_attachments: int = Field(ge=0)


class MessageDomainOverview(ContractModel):
    """A message-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_role``, ``by_status``, ``by_conversation``,
    ``newest_message_at`` and ``average_content_length`` describe the whole
    filtered scope and agree with ``GET /messages/stats``; ``recent_messages`` is
    a bounded newest-first page from ``GET /messages/feed``.
    """

    counts: MessageDomainOverviewCounts
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    by_status: list[StatusMessageCount] = Field(default_factory=list)
    by_conversation: list[ConversationMessageCount] = Field(default_factory=list)
    recent_messages: list[MessageFeedItem] = Field(default_factory=list)
    newest_message_at: Timestamp | None = None
    average_content_length: float = Field(ge=0.0, default=0.0)
    generated_at: Timestamp


__all__ = [
    "MessageDomainOverview",
    "MessageDomainOverviewCounts",
]
