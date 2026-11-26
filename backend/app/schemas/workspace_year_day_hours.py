"""Authoritative workspace activity day-of-year/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the time-axis directories answer one
axis of "when" each, and the week-hour/month-hour/quarter-hour/year-hour/
month-day-hour/year-week-hour/season-hour/half-year-hour directories cross
weekday, month, quarter, relative year, day-of-month, ISO week, meteorological
season and half-year with UTC hour. None answers "on which day of the year
*and* at which UTC hour is each domain most active" — a leap-day-aware annual
time-of-day heatmap a command-center client needs. This directory fills that gap:
a zero-filled, deterministic per-domain 366×24 (``d001``..``d366`` first, hour
ascending) record-count distribution derived fresh from those authoritative
feeds (no second index to drift; removing the router leaves no collection
behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceYearDay`` is the single
``d001``..``d366`` vocabulary using the whole-year day-of-year numbering shared
with the day-of-year profile directory (via ``tm_yday``, so ``d366`` only fills
on a leap day), so a client can reuse its filter chips. Hours are plain integers
(0..23). Every cell is emitted in declaration order; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearDayHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_year_days import WorkspaceYearDay


class WorkspaceYearDayHourCount(ContractModel):
    """Record count for one day-of-year/UTC-hour cell in the window."""

    day: WorkspaceYearDay
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceYearDayHourEntry(ContractModel):
    """Day-of-year/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_day_hour: list[WorkspaceYearDayHourCount] = Field(default_factory=list)
    peak_year_day_hour: WorkspaceYearDayHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearDayHours(ContractModel):
    """Zero-filled per-domain day-of-year/hour directory with whole-scope values."""

    year_day_hours: list[WorkspaceYearDayHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_day_hour: WorkspaceYearDayHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearDayHourCount",
    "WorkspaceYearDayHourEntry",
    "WorkspaceYearDayHours",
]
