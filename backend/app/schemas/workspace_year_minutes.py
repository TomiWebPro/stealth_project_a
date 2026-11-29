"""Authoritative workspace activity year/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The year family answers "which relative year", the minute family "which UTC
minute of the hour" — but neither gives their joint rhythm cross-tab: "is each
domain mostly active at minute 07 of this year, at minute 42 of last year, and
so on". This directory fills that gap: a zero-filled, deterministic per-domain
4×60 (``y0``..``y3`` × UTC minute ``0``..``59``, 240 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the
minute cross-tab row alongside the existing year/hour, year/day-part,
year/weekday and year/day-type directories.

Relative years are the canonical ``WorkspaceYear`` vocabulary (``y0`` = the
calendar year of the response's ``generated_at`` anchor, ``y1`` the year before,
and so on through ``y3``) and minutes are plain integers (``0``..``59``, emitted
in ascending order), both already shared with their profile directories so a
client can reuse its filter chips. The history ``window`` caps the range at 1095
days (1..1095, validated at the router), which can span at most four calendar
years, so the four buckets are always sufficient. Every cell is emitted in
declaration order (y0 first, then minute ascending) with a y0-first/lowest-minute
tie-break; the whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_years import WorkspaceYear


class WorkspaceYearMinuteCount(ContractModel):
    """Record count for one relative-year/UTC-minute cell in the window."""

    year: WorkspaceYear
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceYearMinuteEntry(ContractModel):
    """Year/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_minute: list[WorkspaceYearMinuteCount] = Field(default_factory=list)
    peak_year_minute: WorkspaceYearMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearMinutes(ContractModel):
    """Zero-filled per-domain year/minute directory with whole-scope values."""

    year_minutes: list[WorkspaceYearMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_minute: WorkspaceYearMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearMinuteCount",
    "WorkspaceYearMinuteEntry",
    "WorkspaceYearMinutes",
]
