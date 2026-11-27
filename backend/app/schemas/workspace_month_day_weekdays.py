"""Authoritative workspace activity day-of-month/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-month profile directory answers "which day of the month", the weekday
profile directory "which day of the week" — but neither gives the day-of-month ×
weekly-rhythm cross-tab: "is each domain mostly active on the 1st on a Monday, on
the 15th on a Friday, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 31×7 (``d01``..``d31`` × ``mon``..``sun``) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Days are the canonical ``WorkspaceMonthDay`` vocabulary (stable string keys
``d01``..``d31``), shared with the day-of-month profile directory; weekdays are
the Monday-first ``WorkspaceWeekday`` vocabulary, shared with the weekday profile
directory. Both are already shared with the other workspace directories so a
client can reuse its filter chips. Every cell is emitted in declaration order
(day-of-month first, then Monday-first weekday; lowest-cell tie-break); the
whole-scope values describe the whole filtered scope and are never bounded by the
domain filter.

Mirrors ``frontend/src/types/workspaceMonthDayWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_days import WorkspaceMonthDay
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceMonthDayWeekdayCount(ContractModel):
    """Record count for one day-of-month/weekday cell in the window."""

    day: WorkspaceMonthDay
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceMonthDayWeekdayEntry(ContractModel):
    """Day-of-month/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_weekday: list[WorkspaceMonthDayWeekdayCount] = Field(default_factory=list)
    peak_day_weekday: WorkspaceMonthDayWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayWeekdays(ContractModel):
    """Zero-filled per-domain day-of-month/weekday directory with whole-scope values."""

    day_weekdays: list[WorkspaceMonthDayWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_weekday: WorkspaceMonthDayWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayWeekdayCount",
    "WorkspaceMonthDayWeekdayEntry",
    "WorkspaceMonthDayWeekdays",
]
