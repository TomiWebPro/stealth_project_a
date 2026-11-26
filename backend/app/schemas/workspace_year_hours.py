"""Authoritative workspace activity year-hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the weekday/hour/day-part/minute
directories answer one axis of "when" each, and the week-hour/month-hour/
quarter-hour directories cross weekday × hour, month × hour and quarter × hour.
None answers "in which relative year *and* at which UTC hour is each domain most
active" — a coarse long-horizon time-of-day heatmap a command-center client needs
to plan recurring work across years. This directory fills that gap: a zero-filled,
deterministic per-domain 4×24 (y0-first, hour ascending) record-count distribution
derived fresh from those authoritative feeds (no second index to drift; removing
the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with the
other workspace directories, and ``WorkspaceYear`` is the single y0..y3 relative-
year vocabulary shared with the year directory, so a client can reuse its filter
chips. Hours are plain integers (0..23). Every cell is emitted in declaration
order; the whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_years import WorkspaceYear


class WorkspaceYearHourCount(ContractModel):
    """Record count for one relative-year/UTC-hour cell in the window."""

    year: WorkspaceYear
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceYearHourEntry(ContractModel):
    """Year-hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_hour: list[WorkspaceYearHourCount] = Field(default_factory=list)
    peak_year_hour: WorkspaceYearHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearHours(ContractModel):
    """Zero-filled per-domain year-hour directory with whole-scope values."""

    year_hours: list[WorkspaceYearHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_hour: WorkspaceYearHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearHourCount",
    "WorkspaceYearHourEntry",
    "WorkspaceYearHours",
]
