"""Authoritative workspace activity month-day/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the time-axis directories answer one
axis of "when" each, and the week-hour/month-hour/quarter-hour/year-hour
directories cross weekday, month, quarter and relative year with UTC hour. None
answers "on which day of the month *and* at which UTC hour is each domain most
active" — a billing/delivery-cycle time-of-day heatmap a command-center client
needs. This directory fills that gap: a zero-filled, deterministic per-domain
31×24 (``d01``..``d31`` first, hour ascending) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceMonthDay`` is the single 1..31
day-of-month vocabulary shared with the month-day directory, so a client can
reuse its filter chips. Hours are plain integers (0..23). Every cell is emitted
in declaration order; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthDayHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_days import WorkspaceMonthDay


class WorkspaceMonthDayHourCount(ContractModel):
    """Record count for one day-of-month/UTC-hour cell in the window."""

    day: WorkspaceMonthDay
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceMonthDayHourEntry(ContractModel):
    """Month-day/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_day_hour: list[WorkspaceMonthDayHourCount] = Field(default_factory=list)
    peak_month_day_hour: WorkspaceMonthDayHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayHours(ContractModel):
    """Zero-filled per-domain month-day/hour directory with whole-scope values."""

    month_day_hours: list[WorkspaceMonthDayHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_day_hour: WorkspaceMonthDayHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayHourCount",
    "WorkspaceMonthDayHourEntry",
    "WorkspaceMonthDayHours",
]
