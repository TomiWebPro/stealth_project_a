"""Authoritative workspace activity ISO-week/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week family already answers "which week of the year" and the day-type
family "weekday or weekend" — but neither gives their joint weekly-rhythm
cross-tab: "does a domain's activity in ISO week w07 fall on weekdays or
weekends?". This directory fills that gap in the ISO-week family (alongside the
existing ISO-week/hour, ISO-week/minute, ISO-week/day-part and ISO-week/weekday
directories): a zero-filled, deterministic per-domain 53×2 (``w01``..``w53``
ISO week-of-year × weekday/weekend, 106 cells) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

Weeks are the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and day types the canonical ``WorkspaceDayType``
vocabulary (``weekday`` Monday-Friday, ``weekend`` Saturday-Sunday), both already
shared with their profile directories so a client can reuse its filter chips.
Every cell is emitted in declaration order (week first, then day type, so
``w01`` before ``w53`` and ``weekday`` before ``weekend``) with a lowest-cell
tie-break; the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekDayTypeCount(ContractModel):
    """Record count for one ISO-week/day-type cell in the window."""

    week: WorkspaceWeek
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceIsoWeekDayTypeEntry(ContractModel):
    """ISO-week/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_day_type: list[WorkspaceIsoWeekDayTypeCount] = Field(default_factory=list)
    peak_week_day_type: WorkspaceIsoWeekDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekDayTypes(ContractModel):
    """Zero-filled per-domain ISO-week/day-type directory with whole-scope values."""

    week_day_types: list[WorkspaceIsoWeekDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_day_type: WorkspaceIsoWeekDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekDayTypeCount",
    "WorkspaceIsoWeekDayTypeEntry",
    "WorkspaceIsoWeekDayTypes",
]
