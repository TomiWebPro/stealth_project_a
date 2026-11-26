"""Authoritative workspace activity month-hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the weekday/hour/day-part/minute
directories answer one axis of "when" each, and the week-hour directory crosses
weekday × hour. None answers "in which month *and* at which UTC hour is each
domain most active" — the seasonal time-of-day heatmap a command-center client
needs to plan recurring work. This directory fills that gap: a zero-filled,
deterministic per-domain 12×24 (January first, hour ascending) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceMonth`` is the single
January-first month vocabulary shared with the month directory, so a client can
reuse its filter chips. Hours are plain integers (0..23). Every cell is emitted
in declaration order; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_months import WorkspaceMonth


class WorkspaceMonthHourCount(ContractModel):
    """Record count for one January-first month/UTC-hour cell in the window."""

    month: WorkspaceMonth
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceMonthHourEntry(ContractModel):
    """Month-hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_hour: list[WorkspaceMonthHourCount] = Field(default_factory=list)
    peak_month_hour: WorkspaceMonthHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthHours(ContractModel):
    """Zero-filled per-domain month-hour directory with whole-scope values."""

    month_hours: list[WorkspaceMonthHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_hour: WorkspaceMonthHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthHourCount",
    "WorkspaceMonthHourEntry",
    "WorkspaceMonthHours",
]
