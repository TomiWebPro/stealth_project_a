"""Authoritative workspace activity month/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The month profile directory answers "which month", the minute profile directory
"which UTC minute of the hour" — but neither gives their joint rhythm cross-tab:
"is each domain mostly active at minute 07 of January, at minute 42 of July, and
so on". This directory fills that gap: a zero-filled, deterministic per-domain
12×60 (January-first month × UTC minute ``0``..``59``, 720 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the minute
cross-tab row alongside the existing month/hour, month/day-part, month/weekday,
month/day-type and month/week directories.

Months are the canonical ``WorkspaceMonth`` vocabulary (stable string keys
``jan``..``dec``, January first) and minutes plain integers (``0``..``59``,
emitted ascending), both already shared with their profile directories so a
client can reuse its filter chips. Every cell is emitted in declaration order
(January first, then minute ascending) with a lowest-cell tie-break; the whole-
scope values describe the whole filtered scope and are never bounded by the
domain filter.

Mirrors ``frontend/src/types/workspaceMonthMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_months import WorkspaceMonth


class WorkspaceMonthMinuteCount(ContractModel):
    """Record count for one January-first-month/UTC-minute cell in the window."""

    month: WorkspaceMonth
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceMonthMinuteEntry(ContractModel):
    """Month/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_minute: list[WorkspaceMonthMinuteCount] = Field(default_factory=list)
    peak_month_minute: WorkspaceMonthMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthMinutes(ContractModel):
    """Zero-filled per-domain month/minute directory with whole-scope values."""

    month_minutes: list[WorkspaceMonthMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_minute: WorkspaceMonthMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthMinuteCount",
    "WorkspaceMonthMinuteEntry",
    "WorkspaceMonthMinutes",
]
