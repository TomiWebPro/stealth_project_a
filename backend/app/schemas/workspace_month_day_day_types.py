"""Authoritative workspace activity day-of-month/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-month profile answers "which day of the month", the day-type profile
"weekday or weekend" — but neither gives the day-of-month × day-type cross-tab:
"is each domain mostly active on the 1st on weekdays, on the 15th on weekends,
and so on". This directory fills that gap: a zero-filled, deterministic per-domain
31×2 (``d01``..``d31`` × weekday/weekend) record-count distribution derived fresh
from those authoritative feeds (no second index to drift; removing the router
leaves no collection behind). It completes the day-type cross-tab row alongside
the existing month-day/hour, month-day/day-part and month-day/weekday directories.

Days are the canonical ``WorkspaceMonthDay`` vocabulary (stable string keys
``d01``..``d31``), shared with the day-of-month profile directory; day types are
the ``WorkspaceDayType`` vocabulary (``weekday`` Monday-Friday, ``weekend``
Saturday-Sunday) shared with the day-type profile directory. Both vocabularies
are already shared with the other workspace directories so a client can reuse
its filter chips. Every cell is emitted in declaration order (day-of-month first,
then weekday before weekend) with a lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceMonthDayDayTypes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_month_days import WorkspaceMonthDay


class WorkspaceMonthDayDayTypeCount(ContractModel):
    """Record count for one day-of-month/day-type cell in the window."""

    day: WorkspaceMonthDay
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceMonthDayDayTypeEntry(ContractModel):
    """Day-of-month/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_day_type: list[WorkspaceMonthDayDayTypeCount] = Field(default_factory=list)
    peak_day_day_type: WorkspaceMonthDayDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayDayTypes(ContractModel):
    """Zero-filled per-domain day-of-month/day-type directory with whole-scope values."""

    day_day_types: list[WorkspaceMonthDayDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_day_type: WorkspaceMonthDayDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayDayTypeCount",
    "WorkspaceMonthDayDayTypeEntry",
    "WorkspaceMonthDayDayTypes",
]
