"""Authoritative workspace activity ISO-week/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week family answers "which week of the year" and the weekday family
"which day of the week" — but neither gives their coarsest seasonality cross-tab:
"is each domain mostly active on Mondays of W05, Sundays of W42, and so on". This
directory fills that gap: a zero-filled, deterministic per-domain 53×7
(``w01``..``w53`` ISO week-of-year × Monday-first weekday, 371 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the
weekday cross-tab row alongside the existing minute/day-of-month/week-of-month/
day-of-year/day-type/month/quarter/season/half-year/year × weekday directories.

ISO weeks are the canonical 1..53 ``WorkspaceWeek`` (``w01``..``w53``) vocabulary
and weekdays the Monday-first ``WorkspaceWeekday`` vocabulary, both already shared
with their profile directories so a client can reuse its filter chips. Every cell
is emitted in declaration order (ISO week first, then weekday, so ``w01`` before
``w53`` and ``mon`` before ``sun``) with a lowest-cell tie-break; the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceWeekWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday
from .workspace_weeks import WorkspaceWeek


class WorkspaceWeekWeekdayCount(ContractModel):
    """Record count for one ISO-week/weekday cell in the window."""

    week: WorkspaceWeek
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceWeekWeekdayEntry(ContractModel):
    """ISO-week/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_weekday: list[WorkspaceWeekWeekdayCount] = Field(default_factory=list)
    peak_week_weekday: WorkspaceWeekWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceWeekWeekdays(ContractModel):
    """Zero-filled per-domain ISO-week/weekday directory with whole-scope values."""

    week_weekdays: list[WorkspaceWeekWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_weekday: WorkspaceWeekWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekWeekdayCount",
    "WorkspaceWeekWeekdayEntry",
    "WorkspaceWeekWeekdays",
]
