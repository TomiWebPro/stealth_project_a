"""Authoritative workspace activity half-year/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the time-axis directories answer one
axis of "when" each, and the week-hour/month-hour/quarter-hour/year-hour/
month-day-hour/year-week-hour/season-hour directories cross weekday, month,
quarter, relative year, day-of-month, ISO week and meteorological season with
UTC hour. None answers "in which half of the year *and* at which UTC hour is
each domain most active" — a coarse semiannual time-of-day heatmap a
command-center client needs. This directory fills that gap: a zero-filled,
deterministic per-domain 2×24 (``h1``..``h2`` first, hour ascending)
record-count distribution derived fresh from those authoritative feeds (no
second index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceHalfYear`` is the single
``h1``/``h2`` vocabulary using the whole-month boundaries shared with the
half-year directory (months 1-6 → ``h1``, months 7-12 → ``h2``), so a client can
reuse its filter chips. Hours are plain integers (0..23). Every cell is emitted
in declaration order; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceHalfYearHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_half_years import WorkspaceHalfYear


class WorkspaceHalfYearHourCount(ContractModel):
    """Record count for one half-year/UTC-hour cell in the window."""

    half: WorkspaceHalfYear
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceHalfYearHourEntry(ContractModel):
    """Half-year/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_half_hour: list[WorkspaceHalfYearHourCount] = Field(default_factory=list)
    peak_half_hour: WorkspaceHalfYearHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceHalfYearHours(ContractModel):
    """Zero-filled per-domain half-year/hour directory with whole-scope values."""

    half_year_hours: list[WorkspaceHalfYearHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_half_hour: WorkspaceHalfYearHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceHalfYearHourCount",
    "WorkspaceHalfYearHourEntry",
    "WorkspaceHalfYearHours",
]
