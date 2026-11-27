"""Authoritative workspace activity season/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The season family answers "which meteorological season of the year", the weekday
family "which day of the week" — but neither gives the seasonal × weekly-rhythm
cross-tab: "is each domain mostly active on Monday in spring, on Friday in
autumn, and so on". This directory fills that gap: a zero-filled, deterministic
per-domain 4×7 (``spring``..``winter`` × ``mon``..``sun``) record-count distribution
derived fresh from those authoritative feeds (no second index to drift; removing
the router leaves no collection behind).

Seasons are the canonical ``WorkspaceSeason`` meteorological vocabulary
(spring = Mar-May, summer = Jun-Aug, autumn = Sep-Nov, winter = Dec-Feb),
deliberately distinct from calendar quarters, and weekdays the Monday-first
``WorkspaceWeekday`` vocabulary, both already shared with their profile
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order with a spring-first/Monday-first/lowest-cell tie-break; the
whole-scope values describe the whole filtered scope and are never bounded by the
domain filter.

Mirrors ``frontend/src/types/workspaceSeasonWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_seasons import WorkspaceSeason
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceSeasonWeekdayCount(ContractModel):
    """Record count for one season/weekday cell in the window."""

    season: WorkspaceSeason
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceSeasonWeekdayEntry(ContractModel):
    """Season/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_season_weekday: list[WorkspaceSeasonWeekdayCount] = Field(default_factory=list)
    peak_season_weekday: WorkspaceSeasonWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceSeasonWeekdays(ContractModel):
    """Zero-filled per-domain season/weekday directory with whole-scope values."""

    season_weekdays: list[WorkspaceSeasonWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_season_weekday: WorkspaceSeasonWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceSeasonWeekdayCount",
    "WorkspaceSeasonWeekdayEntry",
    "WorkspaceSeasonWeekdays",
]
