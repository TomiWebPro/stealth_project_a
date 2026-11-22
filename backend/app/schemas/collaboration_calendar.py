"""Authoritative collaboration-calendar contracts.

``GET /collaboration/calendar`` is a newest-first, bounded page of active UTC
calendar days derived fresh from the same authoritative presence/comment signal
projection as ``GET /collaboration/feed`` (no second index), so the calendar, the
feed and ``GET /collaboration/stats`` cannot drift. Signals are bucketed by the
UTC day of their unified ``occurred_at`` recency.

Each active day carries an ISO date, the number of signals on that day and a
zero-filled per-signal-kind breakdown over the canonical ``CollaborationSignal``
order (presence/comment), giving a stable wire shape across the in-memory and
SQLite adapters. ``total`` counts the active days and ``total_signals`` counts
all signals in the filtered scope before the ``limit`` page is applied;
``newest_signal_at`` is the most recent signal's ``occurred_at`` (``None`` when
the scope is empty).

Mirrored in ``frontend/src/types/collaborationCalendar.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .collaboration_feed import CollaborationSignal
from .common import ContractModel, Timestamp


class CollaborationCalendarKindCount(ContractModel):
    """Number of collaboration signals of one canonical kind."""

    kind: CollaborationSignal
    count: int = Field(ge=0)


class CollaborationCalendarDay(ContractModel):
    """Collaboration signals recorded on one UTC calendar day (YYYY-MM-DD)."""

    date: str
    count: int = Field(ge=0)
    by_kind: list[CollaborationCalendarKindCount] = Field(default_factory=list)


class CollaborationCalendar(ContractModel):
    """A newest-first page of active days plus whole-scope signal totals.

    ``total`` is the number of active days (before paging), ``total_signals`` is
    the number of signals in the whole filtered scope, and ``by_kind`` is a
    zero-filled breakdown over the canonical signal kinds. Only days with at
    least one signal are emitted; a client maps them onto a calendar grid where
    absent days have zero activity.
    """

    days: list[CollaborationCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_signals: int = Field(ge=0)
    by_kind: list[CollaborationCalendarKindCount] = Field(default_factory=list)
    newest_signal_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "CollaborationCalendar",
    "CollaborationCalendarDay",
    "CollaborationCalendarKindCount",
]
