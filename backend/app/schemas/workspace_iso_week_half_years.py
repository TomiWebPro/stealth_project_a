"""Authoritative workspace activity ISO-week/half-year directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile answers "which week of the year", and the half-year profile
"which half of the year" — but neither gives their joint cross-tab: "does a
domain's activity in ISO week w07 tend to fall in h1 or h2?". This directory
fills that gap in the ISO-week family (alongside the existing ISO-week/day-part,
day-type, weekday, hour, minute, week-of-month, month, quarter and season
directories): a zero-filled, deterministic per-domain 53×2 (``w01``..``w53`` ISO
week-of-year × ``h1``/``h2`` half-year, 106 cells) record-count distribution
derived fresh from those authoritative feeds (no second index to drift; removing
the router leaves no collection behind).

Weeks use the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and halves the canonical ``WorkspaceHalfYear``
vocabulary (``h1`` = January-June, ``h2`` = July-December), both already shared
with their profile directories so a client can reuse its filter chips. Every
cell is emitted in declaration order (ISO week first, then half; ``w01`` before
``w53`` and ``h1`` before ``h2``) with a lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceIsoWeekHalfYears.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_half_years import WorkspaceHalfYear
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekHalfYearCount(ContractModel):
    """Record count for one ISO-week/half-year cell in the window."""

    iso_week: WorkspaceWeek
    half: WorkspaceHalfYear
    count: int = Field(ge=0)


class WorkspaceIsoWeekHalfYearEntry(ContractModel):
    """ISO-week/half-year directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_iso_week_half: list[WorkspaceIsoWeekHalfYearCount] = Field(
        default_factory=list
    )
    peak_iso_week_half: WorkspaceIsoWeekHalfYearCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekHalfYears(ContractModel):
    """Zero-filled per-domain ISO-week/half-year directory with whole-scope values."""

    iso_week_halves: list[WorkspaceIsoWeekHalfYearEntry] = Field(
        default_factory=list
    )
    total_records: int = Field(ge=0)
    busiest_iso_week_half: WorkspaceIsoWeekHalfYearCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekHalfYearCount",
    "WorkspaceIsoWeekHalfYearEntry",
    "WorkspaceIsoWeekHalfYears",
]
