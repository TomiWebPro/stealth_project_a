"""Authoritative workspace activity ISO-week/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile directory answers "which week of the year", the weekday
profile directory "which day of the week" — but neither gives the ISO-week ×
weekly-rhythm cross-tab: "is each domain mostly active on Monday in week w01, on
Friday in week w20, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 53×7 (``w01``..``w53`` × ``mon``..``sun``) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Weeks are the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks), shared with the ISO-week profile/heatmap directories;
weekdays are the Monday-first ``WorkspaceWeekday`` vocabulary, shared with the
weekday profile directory. Both are already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (w01-first, Monday-first, lowest-cell tie-break); the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekWeekdayCount(ContractModel):
    """Record count for one ISO-week/weekday cell in the window."""

    week: WorkspaceWeek
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceIsoWeekWeekdayEntry(ContractModel):
    """ISO-week/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_weekday: list[WorkspaceIsoWeekWeekdayCount] = Field(default_factory=list)
    peak_week_weekday: WorkspaceIsoWeekWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekWeekdays(ContractModel):
    """Zero-filled per-domain ISO-week/weekday directory with whole-scope values."""

    week_weekdays: list[WorkspaceIsoWeekWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_weekday: WorkspaceIsoWeekWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekWeekdayCount",
    "WorkspaceIsoWeekWeekdayEntry",
    "WorkspaceIsoWeekWeekdays",
]
