"""Authoritative workspace activity month/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The month family already answers "which month of the year" and the day-type
family "weekday or weekend" — but neither gives their joint monthly-rhythm
cross-tab: "does a domain's activity in July fall on weekdays or weekends?".
This directory fills that gap: a zero-filled, deterministic per-domain 12×2
(month-of-year × weekday/weekend) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind). It completes the day-type cross-tab row alongside the
existing month/hour, month/day-part, month/weekday and month/week directories.

Months are the canonical January-first ``WorkspaceMonth`` vocabulary and
``WorkspaceDayType`` is the canonical 1..2 vocabulary (``weekday`` Monday-Friday,
``weekend`` Saturday-Sunday) shared with their profile directories, so a client
can reuse its filter chips. Every cell is emitted in declaration order (month
first, then day-type, so ``jan`` before ``dec`` and ``weekday`` before ``weekend``)
with a lowest-cell tie-break; the whole-scope values describe the whole filtered
scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_months import WorkspaceMonth


class WorkspaceMonthDayTypeCount(ContractModel):
    """Record count for one month/day-type cell in the window."""

    month: WorkspaceMonth
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceMonthDayTypeEntry(ContractModel):
    """Month/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_day_type: list[WorkspaceMonthDayTypeCount] = Field(default_factory=list)
    peak_month_day_type: WorkspaceMonthDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayTypes(ContractModel):
    """Zero-filled per-domain month/day-type directory with whole-scope values."""

    month_day_types: list[WorkspaceMonthDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_day_type: WorkspaceMonthDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayTypeCount",
    "WorkspaceMonthDayTypeEntry",
    "WorkspaceMonthDayTypes",
]
