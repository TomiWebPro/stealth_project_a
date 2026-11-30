"""Authoritative workspace activity week-of-month/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The week-of-month profile directory answers "which week of the month", the minute
profile directory "which UTC minute of the hour" — but neither gives their joint
rhythm cross-tab: "is each domain mostly active at minute 07 of wk1, at minute
42 of wk4, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 5×60 (``wk1``..``wk5`` week-of-month × UTC minute
``0``..``59``, 300 cells) record-count distribution derived fresh from those
authoritative feeds (no second index to drift; removing the router leaves no
collection behind). It completes the minute cross-tab row alongside the
year/half-year/season/quarter/month/ISO-week/minute directories.

Weeks are the canonical ``WorkspaceMonthWeek`` vocabulary (stable string keys
``wk1``..``wk5``, days 1-7, 8-14, 15-21, 22-28, 29-31, shared with
``/workspace/month-weeks``) and minutes plain integers (``0``..``59``, emitted
ascending), both already shared with their profile directories so a client can
reuse its filter chips. Every cell is emitted in declaration order (wk1 first,
then minute ascending) with a lowest-cell tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeekMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_weeks import WorkspaceMonthWeek


class WorkspaceMonthWeekMinuteCount(ContractModel):
    """Record count for one week-of-month/UTC-minute cell in the window."""

    week: WorkspaceMonthWeek
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceMonthWeekMinuteEntry(ContractModel):
    """Week-of-month/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_minute: list[WorkspaceMonthWeekMinuteCount] = Field(default_factory=list)
    peak_week_minute: WorkspaceMonthWeekMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthWeekMinutes(ContractModel):
    """Zero-filled per-domain week-of-month/minute directory with whole-scope values."""

    week_minutes: list[WorkspaceMonthWeekMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_minute: WorkspaceMonthWeekMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeekMinuteCount",
    "WorkspaceMonthWeekMinuteEntry",
    "WorkspaceMonthWeekMinutes",
]
