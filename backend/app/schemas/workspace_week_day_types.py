"""Authoritative workspace activity ISO-week/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-type family already answers "weekday or weekend" and the ISO-week family
"which week of the year" — but neither gives their joint weekly-rhythm cross-tab:
"does a domain's activity in ISO week w07 fall on weekdays or weekends?". This
directory fills that gap: a zero-filled, deterministic per-domain 53×2
(ISO week-of-year × weekday/weekend) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind). It completes the day-type cross-tab row alongside the
existing ISO-week/hour, ISO-week/day-part and ISO-week/weekday directories.

ISO weeks are the canonical 1..53 ``WorkspaceWeek`` vocabulary (``w01``..``w53``,
stable string keys) and ``WorkspaceDayType`` is the canonical 1..2 vocabulary
(``weekday`` Monday-Friday, ``weekend`` Saturday-Sunday) shared with their profile
directories, so a client can reuse its filter chips. Every cell is emitted in
declaration order (week first, then day-type, so ``w01`` before ``w53`` and
``weekday`` before ``weekend``) with a lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceWeekDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_weeks import WorkspaceWeek


class WorkspaceWeekDayTypeCount(ContractModel):
    """Record count for one ISO-week/day-type cell in the window."""

    week: WorkspaceWeek
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceWeekDayTypeEntry(ContractModel):
    """ISO-week/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_day_type: list[WorkspaceWeekDayTypeCount] = Field(default_factory=list)
    peak_week_day_type: WorkspaceWeekDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceWeekDayTypes(ContractModel):
    """Zero-filled per-domain ISO-week/day-type directory with whole-scope values."""

    week_day_types: list[WorkspaceWeekDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_day_type: WorkspaceWeekDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekDayTypeCount",
    "WorkspaceWeekDayTypeEntry",
    "WorkspaceWeekDayTypes",
]
