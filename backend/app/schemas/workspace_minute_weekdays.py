"""Authoritative workspace activity minute/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The minute-of-hour profile directory answers "at which UTC minute", the weekday
profile directory "which day of the week" — but neither gives the minute ×
weekly-rhythm cross-tab: "is each domain mostly active on minute 07 on a Monday,
on minute 42 on a Friday, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 60×7 (UTC minute ``0``..``59`` × Monday-first weekday)
record-count distribution derived fresh from those authoritative feeds (no second
index to drift; removing the router leaves no collection behind).

Minutes are plain integers (0..59, emitted in ascending order) matching the
minute-of-hour profile directory; weekdays are the Monday-first
``WorkspaceWeekday`` vocabulary shared with the weekday profile directory. Both
are already shared with the other workspace directories so a client can reuse its
filter chips. Every cell is emitted in declaration order (minute first, then
Monday-first weekday; lowest-cell tie-break); the whole-scope values describe the
whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMinuteWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceMinuteWeekdayCount(ContractModel):
    """Record count for one UTC-minute/weekday cell in the window."""

    minute: int = Field(ge=0, le=59)
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceMinuteWeekdayEntry(ContractModel):
    """Minute/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_minute_weekday: list[WorkspaceMinuteWeekdayCount] = Field(default_factory=list)
    peak_minute_weekday: WorkspaceMinuteWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMinuteWeekdays(ContractModel):
    """Zero-filled per-domain minute/weekday directory with whole-scope values."""

    minute_weekdays: list[WorkspaceMinuteWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_minute_weekday: WorkspaceMinuteWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMinuteWeekdayCount",
    "WorkspaceMinuteWeekdayEntry",
    "WorkspaceMinuteWeekdays",
]
