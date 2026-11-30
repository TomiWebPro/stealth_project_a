"""Authoritative workspace activity ISO-week/season directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile answers "which week of the year", and the season profile
"which meteorological season" — but neither gives their joint cross-tab: "does a
domain's activity in ISO week w07 tend to fall in spring or autumn?". This
directory fills that gap in the ISO-week family (alongside the existing
ISO-week/day-part, day-type, weekday, hour, minute, week-of-month, month and
quarter directories): a zero-filled, deterministic per-domain 53×4 (``w01``..
``w53`` ISO week-of-year × spring/summer/autumn/winter meteorological season,
212 cells) record-count distribution derived fresh from those authoritative
feeds (no second index to drift; removing the router leaves no collection
behind).

Weeks use the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and seasons the canonical ``WorkspaceSeason``
vocabulary (meteorological whole-month boundaries: spring March-May, summer
June-August, autumn September-November, winter December-February), both already
shared with their profile directories so a client can reuse its filter chips.
Every cell is emitted in declaration order (ISO week first, then season;
``w01`` before ``w53`` and spring before winter) with a lowest-cell tie-break;
the whole-scope values describe the whole filtered scope and are never bounded
by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekSeasons.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_seasons import WorkspaceSeason
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekSeasonCount(ContractModel):
    """Record count for one ISO-week/season cell in the window."""

    iso_week: WorkspaceWeek
    season: WorkspaceSeason
    count: int = Field(ge=0)


class WorkspaceIsoWeekSeasonEntry(ContractModel):
    """ISO-week/season directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_iso_week_season: list[WorkspaceIsoWeekSeasonCount] = Field(
        default_factory=list
    )
    peak_iso_week_season: WorkspaceIsoWeekSeasonCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekSeasons(ContractModel):
    """Zero-filled per-domain ISO-week/season directory with whole-scope values."""

    iso_week_seasons: list[WorkspaceIsoWeekSeasonEntry] = Field(
        default_factory=list
    )
    total_records: int = Field(ge=0)
    busiest_iso_week_season: WorkspaceIsoWeekSeasonCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekSeasonCount",
    "WorkspaceIsoWeekSeasonEntry",
    "WorkspaceIsoWeekSeasons",
]
