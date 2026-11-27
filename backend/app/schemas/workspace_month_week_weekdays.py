"""Authoritative workspace activity week-of-month/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The week-of-month profile directory answers "which week of the month", the
weekday profile directory "which day of the week" — but neither gives the
week-of-month × weekly-rhythm cross-tab: "is each domain mostly active on Monday
in wk1, on Friday in wk4, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 5×7 (``wk1``..``wk5`` × ``mon``..``sun``) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Weeks are the canonical ``WorkspaceMonthWeek`` vocabulary (stable string keys
``wk1``..``wk5``; days 1-7, 8-14, 15-21, 22-28 and 29-31 respectively, with
``wk5`` empty in short/non-leap Februaries), shared with the week-of-month
profile directory; weekdays are the Monday-first ``WorkspaceWeekday`` vocabulary,
shared with the weekday profile directory. Both are already shared with the
other workspace directories so a client can reuse its filter chips. Every cell
is emitted in declaration order (wk1-first, Monday-first, lowest-cell tie-break);
the whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeekWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_weeks import WorkspaceMonthWeek
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceMonthWeekWeekdayCount(ContractModel):
    """Record count for one week-of-month/weekday cell in the window."""

    week: WorkspaceMonthWeek
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceMonthWeekWeekdayEntry(ContractModel):
    """Week-of-month/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_weekday: list[WorkspaceMonthWeekWeekdayCount] = Field(default_factory=list)
    peak_week_weekday: WorkspaceMonthWeekWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthWeekWeekdays(ContractModel):
    """Zero-filled per-domain week-of-month/weekday directory with whole-scope values."""

    week_weekdays: list[WorkspaceMonthWeekWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_weekday: WorkspaceMonthWeekWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeekWeekdayCount",
    "WorkspaceMonthWeekWeekdayEntry",
    "WorkspaceMonthWeekWeekdays",
]
