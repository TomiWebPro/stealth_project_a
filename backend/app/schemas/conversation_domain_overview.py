"""Authoritative conversation-domain overview contracts.

The Chat screen needs one compact snapshot for a "conversation" dashboard card:
whole-scope conversation/message totals, the same zero-filled message role/status
breakdowns ``GET /conversations/stats`` computes, activity recency, and a few
newest conversations from ``GET /conversations/feed``. Requesting those separately
would mean two round trips and a chance of reading them at different times;
deriving the combined view on the backend — where conversations and messages are
authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative conversation/message stores on
every call: there is no second index to drift and removing the router leaves no
collection behind. The counts, breakdowns and recency describe the whole filtered
scope and are never bounded by ``recent_limit``; only ``recent_conversations`` is a
bounded newest-first page. ``last_activity_at`` is ``None`` when the scope holds no
conversations. An optional ``project_id`` narrows the entire snapshot to one
project (an unknown project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/conversationDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .conversation_feed import ConversationFeedItem
from .conversation_stats import RoleMessageCount, StatusMessageCount


class ConversationDomainOverviewCounts(ContractModel):
    """Whole-scope conversation/message totals derived from the authoritative stores."""

    total_conversations: int = Field(ge=0)
    total_messages: int = Field(ge=0)
    average_messages_per_conversation: float = Field(ge=0.0, default=0.0)


class ConversationDomainOverview(ContractModel):
    """A conversation-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_role``, ``by_status`` and ``last_activity_at`` describe the
    whole filtered scope and agree with ``GET /conversations/stats``;
    ``recent_conversations`` is a bounded newest-first page from
    ``GET /conversations/feed``.
    """

    counts: ConversationDomainOverviewCounts
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    by_status: list[StatusMessageCount] = Field(default_factory=list)
    recent_conversations: list[ConversationFeedItem] = Field(default_factory=list)
    last_activity_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "ConversationDomainOverview",
    "ConversationDomainOverviewCounts",
]
