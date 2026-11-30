"""Authoritative workspace activity ISO-week/week-of-month directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile answers "which week of the year", and the week-of-month
profile "which week of the month" — but neither gives their joint cross-tab:
"does a domain's activity in ISO week w07 tend to fall in wk1 or wk4 of its
month?". This directory fills that gap in the ISO-week family (alongside the
existing ISO-week/day-part, day-type, weekday, hour and minute directories): a
zero-filled, deterministic per-domain 53×5 (``w01``..``w53`` ISO week-of-year ×
``wk1``..``wk5`` week-of-month, 265 cells) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

Weeks use the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and week-of-month the canonical ``WorkspaceMonthWeek``
vocabulary (``wk1``..``wk5``; days 1-7, 8-14, 15-21, 22-28 and 29-31 respectively,
with ``wk5`` empty in short/non-leap Februaries), both already shared with their
profile directories so a client can reuse its filter chips. Every cell is
emitted in declaration order (ISO week first, then week-of-month; ``w01`` before
``w53`` and ``wk1`` before ``wk5``) with a lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceIsoWeekMonthWeeks.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_month_weeks import WorkspaceMonthWeek
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekMonthWeekCount(ContractModel):
    """Record count for one ISO-week/week-of-month cell in the window."""

    iso_week: WorkspaceWeek
    month_week: WorkspaceMonthWeek
    count: int = Field(ge=0)


class WorkspaceIsoWeekMonthWeekEntry(ContractModel):
    """ISO-week/week-of-month directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_iso_week_month_week: list[WorkspaceIsoWeekMonthWeekCount] = Field(
        default_factory=list
    )
    peak_iso_week_month_week: WorkspaceIsoWeekMonthWeekCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekMonthWeeks(ContractModel):
    """Zero-filled per-domain ISO-week/week-of-month directory with whole-scope values."""

    iso_week_month_weeks: list[WorkspaceIsoWeekMonthWeekEntry] = Field(
        default_factory=list
    )
    total_records: int = Field(ge=0)
    busiest_iso_week_month_week: WorkspaceIsoWeekMonthWeekCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekMonthWeekCount",
    "WorkspaceIsoWeekMonthWeekEntry",
    "WorkspaceIsoWeekMonthWeeks",
]
