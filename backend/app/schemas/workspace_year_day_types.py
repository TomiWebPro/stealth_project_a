"""Authoritative workspace activity year/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The year family answers "which relative year", the day-type family "weekday or
weekend" — but neither gives their joint rhythm cross-tab: "is each domain mostly
active on weekdays this year, on weekends last year, and so on". This directory
fills that gap: a zero-filled, deterministic per-domain 4×2 (``y0``..``y3`` ×
weekday/weekend) record-count distribution derived fresh from those authoritative
feeds (no second index to drift; removing the router leaves no collection behind).
It completes the day-type cross-tab row alongside the existing year/hour,
year/day-part and year/weekday directories.

Relative years are the canonical ``WorkspaceYear`` vocabulary (``y0`` = the
calendar year of the response's ``generated_at`` anchor, ``y1`` the year before,
and so on through ``y3``) and day types the ``WorkspaceDayType`` vocabulary
(``weekday`` Monday-Friday, ``weekend`` Saturday-Sunday), both already shared with
their profile directories so a client can reuse its filter chips. The history
``window`` caps the range at 1095 days (1..1095, validated at the router), which
can span at most four calendar years, so the four buckets are always sufficient.
Every cell is emitted in declaration order (y0 first, then day-type, so weekday
before weekend) with a y0-first/weekday-first/lowest-cell tie-break; the
whole-scope values describe the whole filtered scope and are never bounded by the
domain filter.

Mirrors ``frontend/src/types/workspaceYearDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_years import WorkspaceYear


class WorkspaceYearDayTypeCount(ContractModel):
    """Record count for one relative-year/day-type cell in the window."""

    year: WorkspaceYear
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceYearDayTypeEntry(ContractModel):
    """Year/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_day_type: list[WorkspaceYearDayTypeCount] = Field(default_factory=list)
    peak_year_day_type: WorkspaceYearDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearDayTypes(ContractModel):
    """Zero-filled per-domain year/day-type directory with whole-scope values."""

    year_day_types: list[WorkspaceYearDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_day_type: WorkspaceYearDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearDayTypeCount",
    "WorkspaceYearDayTypeEntry",
    "WorkspaceYearDayTypes",
]
