"""Authoritative workspace activity ISO-week/day-of-month directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile answers "which week of the year", and the day-of-month
profile "which day of the month" — but neither gives their joint cross-tab:
"does a domain's activity in ISO week w07 tend to fall on particular days of the
month?". This directory fills that gap in the ISO-week family (alongside the
existing ISO-week/day-part, day-type, weekday, hour, minute, week-of-month,
month, quarter, season and half-year directories): a zero-filled, deterministic
per-domain 53×31 (``w01``..``w53`` ISO week-of-year × ``d01``..``d31``
day-of-month, 1643 cells) record-count distribution derived fresh from those
authoritative feeds (no second index to drift; removing the router leaves no
collection behind).

Weeks use the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks, shared with ``/workspace/weeks``) and days the canonical
``WorkspaceMonthDay`` vocabulary (``d01``..``d31`` stable string keys, shared
with the day-of-month profile directories; a record only lands on a day number
that exists in its month, so e.g. ``d31`` cells only fill in months with 31
days). Every cell is emitted in declaration order (ISO week first, then
day-of-month; ``w01`` before ``w53`` and ``d01`` before ``d31``) with a
lowest-cell tie-break; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekMonthDays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_days import WorkspaceMonthDay
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekMonthDayCount(ContractModel):
    """Record count for one ISO-week/day-of-month cell in the window."""

    iso_week: WorkspaceWeek
    day: WorkspaceMonthDay
    count: int = Field(ge=0)


class WorkspaceIsoWeekMonthDayEntry(ContractModel):
    """ISO-week/day-of-month directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_iso_week_day: list[WorkspaceIsoWeekMonthDayCount] = Field(
        default_factory=list
    )
    peak_iso_week_day: WorkspaceIsoWeekMonthDayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekMonthDays(ContractModel):
    """Zero-filled per-domain ISO-week/day-of-month directory with whole-scope values."""

    iso_week_days: list[WorkspaceIsoWeekMonthDayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_iso_week_day: WorkspaceIsoWeekMonthDayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekMonthDayCount",
    "WorkspaceIsoWeekMonthDayEntry",
    "WorkspaceIsoWeekMonthDays",
]
