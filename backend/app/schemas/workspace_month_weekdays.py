"""Authoritative workspace activity month/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The month family answers "which month of the year", the weekday family "which
day of the week" — but neither gives the seasonality × weekly-rhythm cross-tab:
"is each domain mostly active on Monday in January, on Friday in July, and so
on". This directory fills that gap: a zero-filled, deterministic per-domain
12×7 (``jan``..``dec`` × ``mon``..``sun``) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

Months are the canonical January-first ``WorkspaceMonth`` vocabulary and
weekdays the Monday-first ``WorkspaceWeekday`` vocabulary, both already shared
with their profile directories so a client can reuse its filter chips. Every
cell is emitted in declaration order with a January-first/Monday-first/lowest-
cell tie-break; the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeekdays.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_months import WorkspaceMonth
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceMonthWeekdayCount(ContractModel):
    """Record count for one month/weekday cell in the window."""

    month: WorkspaceMonth
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceMonthWeekdayEntry(ContractModel):
    """Month/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_weekday: list[WorkspaceMonthWeekdayCount] = Field(default_factory=list)
    peak_month_weekday: WorkspaceMonthWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthWeekdays(ContractModel):
    """Zero-filled per-domain month/weekday directory with whole-scope values."""

    month_weekdays: list[WorkspaceMonthWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_weekday: WorkspaceMonthWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeekdayCount",
    "WorkspaceMonthWeekdayEntry",
    "WorkspaceMonthWeekdays",
]
