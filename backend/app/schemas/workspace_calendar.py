"""Authoritative workspace calendar contracts.

Each domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a single workspace-wide heatmap needs all of them at once —
fetching 23 calendars one by one would be an N+1 round-trip risk and could read
them at different times. This snapshot fills that gap: one filterable page of
UTC-day buckets aggregating every authoritative per-domain calendar, reusing
those derivations directly (no second index to drift; removing the router leaves
no collection behind).

The canonical ``WorkspaceCalendarDomain`` literal is the single source for the
``domain`` filter and the zero-filled ``by_domain`` breakdown. Only days that
actually contain activity are returned (a client maps them onto a calendar grid
where absent days are zero activity), ordered newest-first by ISO date so the
page is deterministic across the in-memory and SQLite adapters. ``total`` is the
number of distinct active days and ``total_events`` the number of recorded
events, both before the ``days`` page.

Mirrors ``frontend/src/types/workspaceCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp

WorkspaceCalendarDomain = Literal[
    "activity",
    "asset",
    "collaboration",
    "comment",
    "conversation",
    "event",
    "extension",
    "job",
    "lineage",
    "membership",
    "message",
    "orchestration",
    "organization",
    "pipeline",
    "project",
    "publish",
    "retry",
    "search",
    "tag",
    "timeline",
    "upload",
    "user",
    "version",
]


class WorkspaceCalendarDomainCount(ContractModel):
    """Recorded events for one canonical domain."""

    domain: WorkspaceCalendarDomain
    count: int = Field(ge=0)


class WorkspaceCalendarDay(ContractModel):
    """Activity recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_domain: list[WorkspaceCalendarDomainCount] = Field(default_factory=list)


class WorkspaceCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope activity totals.

    ``total`` is the number of distinct active days and ``total_events`` the
    number of events, both before the ``days`` page. ``by_domain`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page.
    """

    days: list[WorkspaceCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_events: int = Field(ge=0)
    by_domain: list[WorkspaceCalendarDomainCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "WorkspaceCalendar",
    "WorkspaceCalendarDay",
    "WorkspaceCalendarDomain",
    "WorkspaceCalendarDomainCount",
]
