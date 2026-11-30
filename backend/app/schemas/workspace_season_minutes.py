"""Authoritative workspace activity season/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The season profile directory answers "which season", the minute profile directory
"which UTC minute of the hour" — but neither gives their joint rhythm cross-tab:
"is each domain mostly active at minute 07 of spring, at minute 42 of winter, and
so on". This directory fills that gap: a zero-filled, deterministic per-domain
4×60 (meteorological season × UTC minute ``0``..``59``, 240 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the minute
cross-tab row alongside the existing season/hour, season/day-part, season/weekday
and season/day-type directories.

Seasons are the canonical ``WorkspaceSeason`` vocabulary (stable string keys
``spring``..``winter``, meteorological whole-month boundaries, deliberately
distinct from calendar quarters) and minutes plain integers (``0``..``59``,
emitted ascending), both already shared with their profile directories so a
client can reuse its filter chips. Every cell is emitted in declaration order
(spring first, then minute ascending) with a lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceSeasonMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_seasons import WorkspaceSeason


class WorkspaceSeasonMinuteCount(ContractModel):
    """Record count for one meteorological-season/UTC-minute cell in the window."""

    season: WorkspaceSeason
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceSeasonMinuteEntry(ContractModel):
    """Season/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_season_minute: list[WorkspaceSeasonMinuteCount] = Field(default_factory=list)
    peak_season_minute: WorkspaceSeasonMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceSeasonMinutes(ContractModel):
    """Zero-filled per-domain season/minute directory with whole-scope values."""

    season_minutes: list[WorkspaceSeasonMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_season_minute: WorkspaceSeasonMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceSeasonMinuteCount",
    "WorkspaceSeasonMinuteEntry",
    "WorkspaceSeasonMinutes",
]
