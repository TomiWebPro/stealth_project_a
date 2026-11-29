"""Authoritative workspace activity half-year/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The half-year profile directory answers "which half of the year", the minute
profile directory "which UTC minute of the hour" — but neither gives their joint
rhythm cross-tab: "is each domain mostly active at minute 07 of h1, at minute 42
of h2, and so on". This directory fills that gap: a zero-filled, deterministic
per-domain 2×60 (``h1``/``h2`` × UTC minute ``0``..``59``, 120 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the
minute cross-tab row alongside the existing half-year/hour, half-year/day-part,
half-year/weekday and half-year/day-type directories.

Halves are the canonical ``WorkspaceHalfYear`` vocabulary (stable string keys
``h1``..``h2``, whole-month boundaries: h1 January-June, h2 July-December) and
minutes plain integers (``0``..``59``, emitted ascending), both already shared
with their profile directories so a client can reuse its filter chips. Every
cell is emitted in declaration order (h1 first, then minute ascending) with a
lowest-cell tie-break; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceHalfYearMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_half_years import WorkspaceHalfYear


class WorkspaceHalfYearMinuteCount(ContractModel):
    """Record count for one half-year/UTC-minute cell in the window."""

    half: WorkspaceHalfYear
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceHalfYearMinuteEntry(ContractModel):
    """Half-year/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_half_minute: list[WorkspaceHalfYearMinuteCount] = Field(default_factory=list)
    peak_half_minute: WorkspaceHalfYearMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceHalfYearMinutes(ContractModel):
    """Zero-filled per-domain half-year/minute directory with whole-scope values."""

    half_year_minutes: list[WorkspaceHalfYearMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_half_minute: WorkspaceHalfYearMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceHalfYearMinuteCount",
    "WorkspaceHalfYearMinuteEntry",
    "WorkspaceHalfYearMinutes",
]
