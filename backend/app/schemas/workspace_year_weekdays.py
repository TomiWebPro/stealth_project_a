"""Authoritative workspace activity year/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The year family answers "which relative year", the weekday family "which day of
the week" — but neither gives the relative-year × weekly-rhythm cross-tab: "is
each domain mostly active on Monday this year, on Friday last year, and so on".
This directory fills that gap: a zero-filled, deterministic per-domain 4×7
(``y0``..``y3`` × ``mon``..``sun``) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind).

Relative years are the canonical ``WorkspaceYear`` vocabulary (``y0`` = the
calendar year of the response's ``generated_at`` anchor, ``y1`` the year before,
and so on through ``y3``), and weekdays the Monday-first ``WorkspaceWeekday``
vocabulary, both already shared with their profile directories so a client can
reuse its filter chips. The history ``window`` caps the range at 1095 days
(1..1095, validated at the router), which can span at most four calendar years,
so the four buckets are always sufficient. Every cell is emitted in declaration
order with a y0-first/Monday-first/lowest-cell tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearWeekdays.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday
from .workspace_years import WorkspaceYear


class WorkspaceYearWeekdayCount(ContractModel):
    """Record count for one relative-year/weekday cell in the window."""

    year: WorkspaceYear
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceYearWeekdayEntry(ContractModel):
    """Year/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_weekday: list[WorkspaceYearWeekdayCount] = Field(default_factory=list)
    peak_year_weekday: WorkspaceYearWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearWeekdays(ContractModel):
    """Zero-filled per-domain year/weekday directory with whole-scope values."""

    year_weekdays: list[WorkspaceYearWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_weekday: WorkspaceYearWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearWeekdayCount",
    "WorkspaceYearWeekdayEntry",
    "WorkspaceYearWeekdays",
]
