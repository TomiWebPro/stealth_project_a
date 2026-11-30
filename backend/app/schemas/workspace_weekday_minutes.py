"""Authoritative workspace activity weekday/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The weekday family answers "which day of the week", the minute family
"which UTC minute of the hour" — but neither gives their joint rhythm cross-tab:
"is each domain mostly active at minute 07 on Monday, at minute 42 on Saturday,
and so on". This directory fills that gap: a zero-filled, deterministic
per-domain 7×60 (Monday-first ``mon``..``sun`` weekday × UTC minute ``0``..``59``,
420 cells) record-count distribution derived fresh from those authoritative
feeds (no second index to drift; removing the router leaves no collection
behind). It completes the minute cross-tab row alongside the year/half-year/
season/quarter/month/ISO-week/week-of-month/day-of-month/minute directories.

Weekdays are the canonical ``WorkspaceWeekday`` vocabulary (Monday-first,
shared with ``/workspace/weekdays``) and minutes plain integers (``0``..``59``,
emitted ascending), both already shared with their profile directories so a
client can reuse its filter chips. Every cell is emitted in declaration order
(Monday first, then minute ascending) with a lowest-cell tie-break; the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceWeekdayMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceWeekdayMinuteCount(ContractModel):
    """Record count for one weekday/UTC-minute cell in the window."""

    weekday: WorkspaceWeekday
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceWeekdayMinuteEntry(ContractModel):
    """Weekday/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_weekday_minute: list[WorkspaceWeekdayMinuteCount] = Field(default_factory=list)
    peak_weekday_minute: WorkspaceWeekdayMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceWeekdayMinutes(ContractModel):
    """Zero-filled per-domain weekday/minute directory with whole-scope values."""

    weekday_minutes: list[WorkspaceWeekdayMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_weekday_minute: WorkspaceWeekdayMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekdayMinuteCount",
    "WorkspaceWeekdayMinuteEntry",
    "WorkspaceWeekdayMinutes",
]
