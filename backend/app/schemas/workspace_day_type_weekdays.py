"""Authoritative workspace activity day-type/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-type family answers "weekday or weekend", the weekday family "which day
of the week" — but neither gives the coarsest weekly-rhythm cross-tab: "is each
domain mostly active on weekday mornings of Monday, weekend evenings of Sunday,
and so on". This directory fills that gap: a zero-filled, deterministic per-domain
2×7 (``weekday``/``weekend`` × Monday-first weekday, 14 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the day-type
cross-tab row alongside the existing day-type × hour and day-type × day-part
directories.

Day types are the canonical Monday-Friday/Saturday-Sunday ``WorkspaceDayType``
vocabulary and weekdays the Monday-first ``WorkspaceWeekday`` vocabulary, both
already shared with their profile directories so a client can reuse its filter
chips. Every cell is emitted in declaration order (day type first, then weekday,
so ``weekday`` before ``weekend`` and ``mon`` before ``sun``) with a lowest-cell
tie-break; the whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceDayTypeWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceDayTypeWeekdayCount(ContractModel):
    """Record count for one day-type/weekday cell in the window."""

    day_type: WorkspaceDayType
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceDayTypeWeekdayEntry(ContractModel):
    """Day-type/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_type_weekday: list[WorkspaceDayTypeWeekdayCount] = Field(default_factory=list)
    peak_day_type_weekday: WorkspaceDayTypeWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceDayTypeWeekdays(ContractModel):
    """Zero-filled per-domain day-type/weekday directory with whole-scope values."""

    day_type_weekdays: list[WorkspaceDayTypeWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_type_weekday: WorkspaceDayTypeWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayTypeWeekdayCount",
    "WorkspaceDayTypeWeekdayEntry",
    "WorkspaceDayTypeWeekdays",
]
