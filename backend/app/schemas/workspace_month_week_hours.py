"""Authoritative workspace activity week-of-month/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The week-of-month profile directory answers "which week of the month", and the
hour-of-day directory answers "which UTC hour" — but neither gives the
within-month time-of-day cross-tab: "in which week of the month *and* at which
UTC hour is each domain most active". This directory fills that gap: a
zero-filled, deterministic per-domain 5×24 (``wk1``..``wk5`` × hour 0..23)
record-count distribution derived fresh from those authoritative feeds (no
second index to drift; removing the router leaves no collection behind).

Weeks are the canonical ``WorkspaceMonthWeek`` vocabulary (stable string keys
``wk1``..``wk5``: days 1-7, 8-14, 15-21, 22-28 and 29-31, with ``wk5`` empty in
short/non-leap Februaries), shared with the week-of-month profile and day-part
directories and distinct from ISO weeks. Hours are plain integers (0..23).
Every cell is emitted in declaration order (wk1-first, hour-ascending); the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeekHours.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_weeks import WorkspaceMonthWeek


class WorkspaceMonthWeekHourCount(ContractModel):
    """Record count for one week-of-month/UTC-hour cell in the window."""

    week: WorkspaceMonthWeek
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceMonthWeekHourEntry(ContractModel):
    """Week-of-month/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_week_hour: list[WorkspaceMonthWeekHourCount] = Field(default_factory=list)
    peak_month_week_hour: WorkspaceMonthWeekHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthWeekHours(ContractModel):
    """Zero-filled per-domain week-of-month/hour directory with whole-scope values."""

    month_week_hours: list[WorkspaceMonthWeekHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_week_hour: WorkspaceMonthWeekHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeekHourCount",
    "WorkspaceMonthWeekHourEntry",
    "WorkspaceMonthWeekHours",
]
