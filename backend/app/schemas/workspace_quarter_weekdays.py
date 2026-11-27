"""Authoritative workspace activity quarter/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The quarter family answers "which calendar quarter of the year", the weekday
family "which day of the week" — but neither gives the seasonal × weekly-rhythm
cross-tab: "is each domain mostly active on Monday in Q1, on Friday in Q3, and
so on". This directory fills that gap: a zero-filled, deterministic per-domain
4×7 (``q1``..``q4`` × ``mon``..``sun``) record-count distribution derived fresh
from those authoritative feeds (no second index to drift; removing the router
leaves no collection behind).

Quarters are the canonical January-first calendar ``WorkspaceQuarter``
vocabulary and weekdays the Monday-first ``WorkspaceWeekday`` vocabulary, both
already shared with their profile directories so a client can reuse its filter
chips. Every cell is emitted in declaration order with a Q1-first/Monday-first/
lowest-cell tie-break; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceQuarterWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_quarters import WorkspaceQuarter
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceQuarterWeekdayCount(ContractModel):
    """Record count for one quarter/weekday cell in the window."""

    quarter: WorkspaceQuarter
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceQuarterWeekdayEntry(ContractModel):
    """Quarter/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_quarter_weekday: list[WorkspaceQuarterWeekdayCount] = Field(default_factory=list)
    peak_quarter_weekday: WorkspaceQuarterWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceQuarterWeekdays(ContractModel):
    """Zero-filled per-domain quarter/weekday directory with whole-scope values."""

    quarter_weekdays: list[WorkspaceQuarterWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_quarter_weekday: WorkspaceQuarterWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceQuarterWeekdayCount",
    "WorkspaceQuarterWeekdayEntry",
    "WorkspaceQuarterWeekdays",
]
