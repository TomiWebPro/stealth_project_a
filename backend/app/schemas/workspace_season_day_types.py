"""Authoritative workspace activity season/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The season family already answers "which meteorological season of the year" and
the day-type family "weekday or weekend" — but neither gives their joint
seasonal-rhythm cross-tab: "does a domain's activity in summer fall on weekdays
or weekends?". This directory fills that gap: a zero-filled, deterministic
per-domain 4×2 (meteorological season × weekday/weekend) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the
day-type cross-tab row alongside the existing season/hour, season/day-part and
season/weekday directories.

Seasons are the canonical spring-first ``WorkspaceSeason`` vocabulary
(meteorological whole-month boundaries: spring = Mar-May, summer = Jun-Aug,
autumn = Sep-Nov, winter = Dec-Feb) and ``WorkspaceDayType`` is the canonical
1..2 vocabulary (``weekday`` Monday-Friday, ``weekend`` Saturday-Sunday) shared
with their profile directories, so a client can reuse its filter chips. Every
cell is emitted in declaration order (season first, then day-type, so ``spring``
before ``winter`` and ``weekday`` before ``weekend``) with a lowest-cell
tie-break; the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceSeasonDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_seasons import WorkspaceSeason


class WorkspaceSeasonDayTypeCount(ContractModel):
    """Record count for one season/day-type cell in the window."""

    season: WorkspaceSeason
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceSeasonDayTypeEntry(ContractModel):
    """Season/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_season_day_type: list[WorkspaceSeasonDayTypeCount] = Field(default_factory=list)
    peak_season_day_type: WorkspaceSeasonDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceSeasonDayTypes(ContractModel):
    """Zero-filled per-domain season/day-type directory with whole-scope values."""

    season_day_types: list[WorkspaceSeasonDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_season_day_type: WorkspaceSeasonDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceSeasonDayTypeCount",
    "WorkspaceSeasonDayTypeEntry",
    "WorkspaceSeasonDayTypes",
]
