"""Authoritative timeline activity calendar contracts.

The unified workspace timeline (``schemas/timeline``) offers a newest-first feed
and ``GET /timeline/stats`` a project/kind aggregate, but neither groups activity
into calendar days — the shape a heatmap or "daily activity" panel needs. This
snapshot fills that gap: the entry stream is bucketed by UTC calendar day, each
day carrying a zero-filled per-kind breakdown, plus whole-scope totals.

Everything is derived fresh from the same authoritative timeline derivation as
``GET /timeline`` and ``GET /timeline/stats`` on every call (no second index to
drift; removing the router leaves no collection behind). Only days that actually
contain activity are returned — a client can map them onto a calendar grid where
absent days have zero activity — and they are ordered newest-first by ISO date so
the page is deterministic across the in-memory and SQLite adapters. ``total`` and
``total_entries`` count the whole filtered scope before the ``limit`` page.

Mirrors ``frontend/src/types/timelineCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .timeline import TimelineKindCount


class TimelineCalendarDay(ContractModel):
    """Activity recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_kind: list[TimelineKindCount] = Field(default_factory=list)


class TimelineCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope activity totals.

    ``total`` is the number of distinct active days and ``total_entries`` the
    number of timeline entries, both before the ``limit`` page. ``by_kind`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page.
    """

    days: list[TimelineCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_entries: int = Field(ge=0)
    by_kind: list[TimelineKindCount] = Field(default_factory=list)
    newest_entry_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["TimelineCalendar", "TimelineCalendarDay"]
