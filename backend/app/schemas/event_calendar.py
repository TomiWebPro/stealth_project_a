"""Authoritative job event calendar contracts.

``GET /events/feed`` and ``GET /events/stats`` expose job events newest-first and
as aggregates, but neither groups them into calendar days — the shape a heatmap or
"daily automation activity" panel needs. This snapshot fills that gap: events are
bucketed by the UTC calendar day of their timestamp, each day carrying a zero-filled
event-type breakdown, plus whole-scope totals and newest-event recency.

Everything is derived fresh from the same authoritative event feed derivation as
``GET /events/feed`` on every call (no second index to drift; removing the router
leaves no collection behind). The feed joins events to their parent jobs for
project attribution, skipping orphans, and applies the project/type scopes, so the
calendar inherits identical filtering and 404 behaviour. Only days that actually
contain events are returned — a client can map them onto a calendar grid where
absent days have zero activity — ordered newest-first by ISO date for a
deterministic page across the in-memory and SQLite adapters. ``total`` (active
days), ``total_events`` and ``by_type`` describe the whole filtered scope before
the ``limit`` page; ``by_type`` is zero-filled over the canonical ``JobEventType``
order and agrees with ``/events/stats``.

Mirrors ``frontend/src/types/eventCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .event_stats import EventTypeCount


class EventCalendarDay(ContractModel):
    """Job events emitted on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_type: list[EventTypeCount] = Field(default_factory=list)


class EventCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope event totals.

    ``total`` is the number of distinct active days and ``total_events`` the
    number of events in scope, both before the ``limit`` page. ``by_type`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_event_at`` is ``None`` when no events are in scope.
    """

    days: list[EventCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_events: int = Field(ge=0)
    by_type: list[EventTypeCount] = Field(default_factory=list)
    newest_event_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["EventCalendar", "EventCalendarDay"]
