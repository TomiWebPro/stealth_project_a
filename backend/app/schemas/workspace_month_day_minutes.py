"""Authoritative workspace activity day-of-month/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-month family answers "which day of the month", the minute family
"which UTC minute of the hour" — but neither gives their joint rhythm cross-tab:
"is each domain mostly active at minute 07 of d01, at minute 42 of d29, and so
on". This directory fills that gap: a zero-filled, deterministic per-domain
31×60 (``d01``..``d31`` day-of-month × UTC minute ``0``..``59``, 1860 cells)
record-count distribution derived fresh from those authoritative feeds (no
second index to drift; removing the router leaves no collection behind). It
completes the minute cross-tab row alongside the year/half-year/season/quarter/
month/ISO-week/week-of-month/minute directories.

Days are the canonical ``WorkspaceMonthDay`` vocabulary (stable string keys
``d01``..``d31``, days 1..31 of the month, shared with
``/workspace/month-days``) and minutes plain integers (``0``..``59``, emitted
ascending), both already shared with their profile directories so a client can
reuse its filter chips. Every cell is emitted in declaration order (d01 first,
then minute ascending) with a lowest-cell tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthDayMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_days import WorkspaceMonthDay


class WorkspaceMonthDayMinuteCount(ContractModel):
    """Record count for one day-of-month/UTC-minute cell in the window."""

    day: WorkspaceMonthDay
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceMonthDayMinuteEntry(ContractModel):
    """Day-of-month/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_minute: list[WorkspaceMonthDayMinuteCount] = Field(default_factory=list)
    peak_day_minute: WorkspaceMonthDayMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayMinutes(ContractModel):
    """Zero-filled per-domain day-of-month/minute directory with whole-scope values."""

    day_minutes: list[WorkspaceMonthDayMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_minute: WorkspaceMonthDayMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayMinuteCount",
    "WorkspaceMonthDayMinuteEntry",
    "WorkspaceMonthDayMinutes",
]
