"""Authoritative workspace activity day-of-year/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-year profile directory answers "which day of the year", the weekday
profile directory "which day of the week" — but neither gives the day-of-year ×
weekly-rhythm cross-tab: "is each domain mostly active on d001 on a Monday, on
d200 on a Friday, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 366×7 (day-of-year ``d001``..``d366`` × Monday-first
weekday) record-count distribution derived fresh from those authoritative feeds
(no second index to drift; removing the router leaves no collection behind).

Days use whole-year ``tm_yday`` numbering (``d001``..``d366``, stable string keys
shared with the day-of-year profile directory; ``d366`` only fills on a leap
day). Weekdays are the Monday-first ``WorkspaceWeekday`` vocabulary shared with
the weekday profile directory. Both are already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (day-of-year first, then Monday-first weekday; lowest-cell
tie-break); the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearDayWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday
from .workspace_year_days import WorkspaceYearDay


class WorkspaceYearDayWeekdayCount(ContractModel):
    """Record count for one day-of-year/weekday cell in the window."""

    day: WorkspaceYearDay
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceYearDayWeekdayEntry(ContractModel):
    """Day-of-year/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_day_weekday: list[WorkspaceYearDayWeekdayCount] = Field(default_factory=list)
    peak_year_day_weekday: WorkspaceYearDayWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearDayWeekdays(ContractModel):
    """Zero-filled per-domain day-of-year/weekday directory with whole-scope values."""

    year_day_weekdays: list[WorkspaceYearDayWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_day_weekday: WorkspaceYearDayWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearDayWeekdayCount",
    "WorkspaceYearDayWeekdayEntry",
    "WorkspaceYearDayWeekdays",
]
