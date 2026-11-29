"""Authoritative workspace activity week-of-month/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The week-of-month profile answers "which week of the month", the day-type profile
"weekday or weekend" — but neither gives the week-of-month × day-type cross-tab:
"is each domain mostly active on weekdays in wk1, on weekends in wk4, and so on".
This directory fills that gap: a zero-filled, deterministic per-domain 5×2
(``wk1``..``wk5`` × weekday/weekend) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind). It completes the week-of-month cross-tab row alongside the
existing month-week/hour, month-week/day-part and month-week/weekday directories.

Weeks are the canonical ``WorkspaceMonthWeek`` vocabulary (stable string keys
``wk1``..``wk5``; days 1-7, 8-14, 15-21, 22-28 and 29-31 respectively, with
``wk5`` empty in short/non-leap Februaries), shared with the week-of-month profile
directory; day types are the ``WorkspaceDayType`` vocabulary (``weekday``
Monday-Friday, ``weekend`` Saturday-Sunday) shared with the day-type profile
directory. Both vocabularies are already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (wk1-first, then weekday before weekend) with a lowest-cell
tie-break; the whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeekDayTypes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_month_weeks import WorkspaceMonthWeek


class WorkspaceMonthWeekDayTypeCount(ContractModel):
    """Record count for one week-of-month/day-type cell in the window."""

    week: WorkspaceMonthWeek
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceMonthWeekDayTypeEntry(ContractModel):
    """Week-of-month/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_day_type: list[WorkspaceMonthWeekDayTypeCount] = Field(default_factory=list)
    peak_week_day_type: WorkspaceMonthWeekDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthWeekDayTypes(ContractModel):
    """Zero-filled per-domain week-of-month/day-type directory with whole-scope values."""

    week_day_types: list[WorkspaceMonthWeekDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_day_type: WorkspaceMonthWeekDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeekDayTypeCount",
    "WorkspaceMonthWeekDayTypeEntry",
    "WorkspaceMonthWeekDayTypes",
]
