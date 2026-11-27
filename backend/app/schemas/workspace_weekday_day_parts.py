"""Authoritative workspace activity weekday/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which day of the week", the hour family "at which
UTC hour", and the day-part family "in which broad part of the day" — but none
answers "which weekday *and* part of the day together" at a coarse,
planning-friendly resolution. This directory fills that gap: a zero-filled,
deterministic per-domain 7×4 (``mon``..``sun`` × ``night``/``morning``/
``afternoon``/``evening``) record-count distribution derived fresh from those
authoritative feeds (no second index to drift; removing the router leaves no
collection behind).

Weekdays are the canonical Monday-first ``WorkspaceWeekday`` vocabulary and
parts are the same 6-hour UTC bands as the day-part profile directory
(``WorkspaceDayPart``), both already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order with a Monday-first/night-first/lowest-cell tie-break; the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceWeekdayDayParts.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceWeekdayDayPartCount(ContractModel):
    """Record count for one weekday/day-part cell in the window."""

    weekday: WorkspaceWeekday
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceWeekdayDayPartEntry(ContractModel):
    """Weekday/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_weekday_day_part: list[WorkspaceWeekdayDayPartCount] = Field(default_factory=list)
    peak_weekday_day_part: WorkspaceWeekdayDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceWeekdayDayParts(ContractModel):
    """Zero-filled per-domain weekday/day-part directory with whole-scope values."""

    weekday_day_parts: list[WorkspaceWeekdayDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_weekday_day_part: WorkspaceWeekdayDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekdayDayPartCount",
    "WorkspaceWeekdayDayPartEntry",
    "WorkspaceWeekdayDayParts",
]
