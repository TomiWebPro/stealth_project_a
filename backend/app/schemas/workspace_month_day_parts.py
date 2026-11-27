"""Authoritative workspace activity month/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The month family answers "which month of the year", the day-part family "which
broad part of the day", and the weekday/day-part and day-type/day-part
directories answer "which weekday (or weekday/weekend) *and* part together" — but
none gives the annual planning cross-tab: "is each domain mostly active on
January mornings, July evenings, and so on". This directory fills that gap: a
zero-filled, deterministic per-domain 12×4 (``jan``..``dec`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution
derived fresh from those authoritative feeds (no second index to drift;
removing the router leaves no collection behind).

Months are the canonical January-first ``WorkspaceMonth`` vocabulary and parts
are the same 6-hour UTC bands as the day-part profile directory
(``WorkspaceDayPart``), both already shared with the other workspace directories
so a client can reuse its filter chips. Every cell is emitted in declaration
order with a January-first/night-first/lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceMonthDayParts.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_months import WorkspaceMonth


class WorkspaceMonthDayPartCount(ContractModel):
    """Record count for one month/day-part cell in the window."""

    month: WorkspaceMonth
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceMonthDayPartEntry(ContractModel):
    """Month/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_day_part: list[WorkspaceMonthDayPartCount] = Field(default_factory=list)
    peak_month_day_part: WorkspaceMonthDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayParts(ContractModel):
    """Zero-filled per-domain month/day-part directory with whole-scope values."""

    month_day_parts: list[WorkspaceMonthDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_day_part: WorkspaceMonthDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayPartCount",
    "WorkspaceMonthDayPartEntry",
    "WorkspaceMonthDayParts",
]
