"""Authoritative conversation calendar contracts.

``GET /conversations/feed`` and ``GET /conversations/stats`` expose conversations
newest-first and as aggregates, but neither groups them into calendar days — the
shape a heatmap or "daily chat activity" panel needs. This snapshot fills that
gap: conversations are bucketed by the UTC calendar day of their creation, each
day carrying a zero-filled last-message-role breakdown, plus whole-scope totals
and newest-conversation recency.

Everything is derived fresh from the same authoritative conversation feed
derivation as ``GET /conversations/feed`` on every call (no second index to drift;
removing the router leaves no collection behind). Only days that actually contain
conversations are returned — a client can map them onto a calendar grid where
absent days have zero activity — and they are ordered newest-first by ISO date so
the page is deterministic across the in-memory and SQLite adapters. ``total``
(active days), ``total_conversations`` and ``by_role`` describe the whole filtered
scope before the ``limit`` page. ``by_role`` is zero-filled over the canonical
message roles and agrees with ``/conversations/stats``; a conversation with no
messages (and therefore no last-message role) contributes to ``count`` but to no
``by_role`` bucket.

Mirrors ``frontend/src/types/conversationCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .conversation_stats import RoleMessageCount


class ConversationCalendarDay(ContractModel):
    """Conversations created on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)


class ConversationCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope conversation totals.

    ``total`` is the number of distinct active days and ``total_conversations`` the
    number of conversations in scope, both before the ``limit`` page. ``by_role``
    is a zero-filled breakdown over the whole filtered scope and is never bounded
    by the page. ``newest_conversation_at`` is ``None`` when no conversations are
    in scope.
    """

    days: list[ConversationCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_conversations: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    newest_conversation_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["ConversationCalendar", "ConversationCalendarDay"]
