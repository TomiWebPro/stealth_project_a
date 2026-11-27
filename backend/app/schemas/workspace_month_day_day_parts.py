"""Authoritative workspace activity day-of-month/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-month profile directory answers "which day of the month", the
month/day-part directory answers "which month *and* part of the day", and the
month-day/hour heatmap answers "which day of the month *and* UTC hour" — but
none gives the monthly-cycle time-of-day cross-tab: "on which day of the month
*and* in which broad part of the day is each domain most active". This directory
fills that gap: a zero-filled, deterministic per-domain 31×4
(``d01``..``d31`` × ``night``/``morning``/``afternoon``/``evening``) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Days are the canonical ``WorkspaceMonthDay`` vocabulary (``d01``..``d31``,
stable string keys so the wire vocabulary is identical on both sides), shared
with the day-of-month profile and hour-heatmap directories. Parts are the same
6-hour UTC bands as the day-part profile directory (``WorkspaceDayPart``). Both
are already shared with the other workspace directories so a client can reuse
its filter chips. Every cell is emitted in declaration order (d01-first,
night-first); the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthDayDayParts.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_month_days import WorkspaceMonthDay


class WorkspaceMonthDayDayPartCount(ContractModel):
    """Record count for one day-of-month/day-part cell in the window."""

    day: WorkspaceMonthDay
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceMonthDayDayPartEntry(ContractModel):
    """Day-of-month/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_month_day_day_part: list[WorkspaceMonthDayDayPartCount] = Field(default_factory=list)
    peak_month_day_day_part: WorkspaceMonthDayDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthDayDayParts(ContractModel):
    """Zero-filled per-domain day-of-month/day-part directory with whole-scope values."""

    month_day_day_parts: list[WorkspaceMonthDayDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month_day_day_part: WorkspaceMonthDayDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDayDayPartCount",
    "WorkspaceMonthDayDayPartEntry",
    "WorkspaceMonthDayDayParts",
]
