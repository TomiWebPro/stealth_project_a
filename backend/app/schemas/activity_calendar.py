"""Authoritative activity calendar contracts.

The workspace activity feed (``schemas/activity``) derives asset/publish/job/comment
events from the authoritative stores and ``GET /activity/stats`` aggregates that
same stream, but neither groups activity into calendar days — the shape a heatmap
or "daily activity" panel needs. This snapshot fills that gap: the event stream is
bucketed by UTC calendar day, each day carrying a zero-filled per-kind breakdown,
plus whole-scope totals and newest-event recency.

Everything is derived fresh from the same authoritative activity derivation as
``GET /activity`` and ``GET /activity/stats`` on every call (no second index to
drift; removing the router leaves no collection behind). Only days that actually
contain activity are returned — a client can map them onto a calendar grid where
absent days have zero activity — and they are ordered newest-first by ISO date so
the page is deterministic across the in-memory and SQLite adapters. ``total`` and
``total_events`` count the whole filtered scope before the ``limit`` page.

Mirrors ``frontend/src/types/activityCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .activity_stats import ActivityKindCount
from .common import ContractModel, Timestamp


class ActivityCalendarDay(ContractModel):
    """Activity recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_kind: list[ActivityKindCount] = Field(default_factory=list)


class ActivityCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope activity totals.

    ``total`` is the number of distinct active days and ``total_events`` the
    number of activity events, both before the ``limit`` page. ``by_kind`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_event_at`` is ``None`` when there are no events in scope.
    """

    days: list[ActivityCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_events: int = Field(ge=0)
    by_kind: list[ActivityKindCount] = Field(default_factory=list)
    newest_event_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["ActivityCalendar", "ActivityCalendarDay"]
