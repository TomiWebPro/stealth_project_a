"""Authoritative workspace activity year/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The month/day-part directory answers "which month *and* part of the day", and the
year-hour directory answers "which relative year *and* UTC hour" — but neither
gives the long-horizon time-of-day cross-tab: "in which relative year *and* which
broad part of the day is each domain most active". This directory fills that gap:
a zero-filled, deterministic per-domain 4×4 (``y0``..``y3`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

Relative years are the canonical ``WorkspaceYear`` vocabulary (``y0`` is the
year of ``generated_at``, ``y1`` the year before it, through ``y3`` — the 1095-day
maximum window spans at most four calendar years) shared with the year
directories, and parts are the same 6-hour UTC bands as the day-part profile
directory (``WorkspaceDayPart``), both already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (y0-first, night-first); the whole-scope values describe the
whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_years import WorkspaceYear


class WorkspaceYearDayPartCount(ContractModel):
    """Record count for one relative-year/day-part cell in the window."""

    year: WorkspaceYear
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceYearDayPartEntry(ContractModel):
    """Year/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_day_part: list[WorkspaceYearDayPartCount] = Field(default_factory=list)
    peak_year_day_part: WorkspaceYearDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearDayParts(ContractModel):
    """Zero-filled per-domain year/day-part directory with whole-scope values."""

    year_day_parts: list[WorkspaceYearDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_day_part: WorkspaceYearDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearDayPartCount",
    "WorkspaceYearDayPartEntry",
    "WorkspaceYearDayParts",
]
