"""Authoritative message calendar contracts.

``GET /messages/feed`` and ``GET /messages/stats`` expose messages newest-first and
as aggregates, but neither groups them into calendar days — the shape a heatmap or
"daily chat activity" panel needs. This snapshot fills that gap: messages are
bucketed by the UTC calendar day of their creation, each day carrying a zero-filled
message-role breakdown, plus whole-scope totals and newest-message recency.

Everything is derived fresh from the same authoritative message feed derivation as
``GET /messages/feed`` on every call (no second index to drift; removing the router
leaves no collection behind). Only days that actually contain messages are returned
— a client can map them onto a calendar grid where absent days have zero activity —
and they are ordered newest-first by ISO date so the page is deterministic across
the in-memory and SQLite adapters. ``total`` (active days), ``total_messages`` and
``by_role`` describe the whole filtered scope before the ``limit`` page. ``by_role``
is zero-filled over the canonical message roles and agrees with ``/messages/stats``.

Mirrors ``frontend/src/types/messageCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .conversation_stats import RoleMessageCount


class MessageCalendarDay(ContractModel):
    """Messages created on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)


class MessageCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope message totals.

    ``total`` is the number of distinct active days and ``total_messages`` the
    number of messages in scope, both before the ``limit`` page. ``by_role`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_message_at`` is ``None`` when no messages are in scope.
    """

    days: list[MessageCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_messages: int = Field(ge=0)
    by_role: list[RoleMessageCount] = Field(default_factory=list)
    newest_message_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["MessageCalendar", "MessageCalendarDay"]
