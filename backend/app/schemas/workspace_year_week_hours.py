"""Authoritative workspace activity ISO-week/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the time-axis directories answer one
axis of "when" each, and the week-hour/month-hour/quarter-hour/year-hour/
month-day-hour directories cross weekday, month, quarter, relative year and
day-of-month with UTC hour. None answers "in which ISO week of the year *and* at
which UTC hour is each domain most active" — a seasonality time-of-day heatmap a
command-center client needs. This directory fills that gap: a zero-filled,
deterministic per-domain 53×24 (``w01``..``w53`` first, hour ascending)
record-count distribution derived fresh from those authoritative feeds (no
second index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceWeek`` is the single 1..53 ISO
week vocabulary shared with the week-of-year directory, so a client can reuse
its filter chips. Hours are plain integers (0..23). Every cell is emitted in
declaration order; the whole-scope values describe the whole filtered scope and
are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearWeekHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weeks import WorkspaceWeek


class WorkspaceYearWeekHourCount(ContractModel):
    """Record count for one ISO-week/UTC-hour cell in the window."""

    week: WorkspaceWeek
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceYearWeekHourEntry(ContractModel):
    """ISO-week/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_week_hour: list[WorkspaceYearWeekHourCount] = Field(default_factory=list)
    peak_year_week_hour: WorkspaceYearWeekHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearWeekHours(ContractModel):
    """Zero-filled per-domain ISO-week/hour directory with whole-scope values."""

    year_week_hours: list[WorkspaceYearWeekHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_week_hour: WorkspaceYearWeekHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearWeekHourCount",
    "WorkspaceYearWeekHourEntry",
    "WorkspaceYearWeekHours",
]
