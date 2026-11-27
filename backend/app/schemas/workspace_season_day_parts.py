"""Authoritative workspace activity season/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The season profile directory answers "which season", the day-part profile
directory answers "which part of the day" — but neither gives the seasonal
time-of-day cross-tab: "in which meteorological season *and* which broad part of
the day is each domain most active". This directory fills that gap: a
zero-filled, deterministic per-domain 4×4 (``spring``/``summer``/``autumn``/
``winter`` × ``night``/``morning``/``afternoon``/``evening``) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Seasons are the canonical ``WorkspaceSeason`` vocabulary (meteorological,
whole-month boundaries: spring March-May, summer June-August, autumn
September-November, winter December-February) deliberately distinct from
calendar quarters (Q1..Q4), shared with the season profile/heatmap directories.
Parts are the same 6-hour UTC bands as the day-part profile directory
(``WorkspaceDayPart``). Both are already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (spring-first, night-first); the whole-scope values describe
the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceSeasonDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_seasons import WorkspaceSeason


class WorkspaceSeasonDayPartCount(ContractModel):
    """Record count for one meteorological-season/day-part cell in the window."""

    season: WorkspaceSeason
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceSeasonDayPartEntry(ContractModel):
    """Season/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_season_day_part: list[WorkspaceSeasonDayPartCount] = Field(default_factory=list)
    peak_season_day_part: WorkspaceSeasonDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceSeasonDayParts(ContractModel):
    """Zero-filled per-domain season/day-part directory with whole-scope values."""

    season_day_parts: list[WorkspaceSeasonDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_season_day_part: WorkspaceSeasonDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceSeasonDayPartCount",
    "WorkspaceSeasonDayPartEntry",
    "WorkspaceSeasonDayParts",
]
