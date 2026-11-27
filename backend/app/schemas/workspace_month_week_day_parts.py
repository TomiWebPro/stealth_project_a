"""Authoritative workspace activity week-of-month/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The week-of-month profile directory answers "which week of the month", and the
day-part profile directory answers "which part of the day" — but neither gives
the within-month time-of-day cross-tab: "in which week of the month *and* which
broad part of the day is each domain most active". This directory fills that
gap: a zero-filled, deterministic per-domain 5×4 (``wk1``..``wk5`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution
derived fresh from those authoritative feeds (no second index to drift;
removing the router leaves no collection behind).

Weeks are the canonical ``WorkspaceMonthWeek`` vocabulary (stable string keys
``wk1``..``wk5``: days 1-7, 8-14, 15-21, 22-28 and 29-31, with ``wk5`` empty in
short/non-leap Februaries), shared with the week-of-month profile directory.
Parts are the same 6-hour UTC bands as the day-part profile directory
(``WorkspaceDayPart``). Both are already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (wk1-first, night-first); the whole-scope values describe the
whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeekDayParts.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_month_weeks import WorkspaceMonthWeek


class WorkspaceMonthWeekDayPartCount(ContractModel):
    """Record count for one week-of-month/day-part cell in the window."""

    week: WorkspaceMonthWeek
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceMonthWeekDayPartEntry(ContractModel):
    """Week-of-month/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_day_part: list[WorkspaceMonthWeekDayPartCount] = Field(default_factory=list)
    peak_week_day_part: WorkspaceMonthWeekDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMonthWeekDayParts(ContractModel):
    """Zero-filled per-domain week-of-month/day-part directory with whole-scope values."""

    week_day_parts: list[WorkspaceMonthWeekDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_day_part: WorkspaceMonthWeekDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeekDayPartCount",
    "WorkspaceMonthWeekDayPartEntry",
    "WorkspaceMonthWeekDayParts",
]
