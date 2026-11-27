"""Authoritative workspace activity half-year/weekday directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The half-year family answers "which half of the year", the weekday family "which
day of the week" — but neither gives the coarse half-year × weekly-rhythm
cross-tab: "is each domain mostly active on Monday in H1, on Friday in H2, and
so on". This directory fills that gap: a zero-filled, deterministic per-domain
2×7 (``h1``..``h2`` × ``mon``..``sun``) record-count distribution derived fresh
from those authoritative feeds (no second index to drift; removing the router
leaves no collection behind).

Halves are the canonical ``WorkspaceHalfYear`` vocabulary (``h1`` =
Jan-Jun, ``h2`` = Jul-Dec) and weekdays the Monday-first ``WorkspaceWeekday``
vocabulary, both already shared with their profile directories so a client can
reuse its filter chips. Every cell is emitted in declaration order with an
h1-first/Monday-first/lowest-cell tie-break; the whole-scope values describe the
whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceHalfYearWeekdays.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_half_years import WorkspaceHalfYear
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceHalfYearWeekdayCount(ContractModel):
    """Record count for one half-year/weekday cell in the window."""

    half: WorkspaceHalfYear
    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceHalfYearWeekdayEntry(ContractModel):
    """Half-year/weekday directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_half_weekday: list[WorkspaceHalfYearWeekdayCount] = Field(default_factory=list)
    peak_half_weekday: WorkspaceHalfYearWeekdayCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceHalfYearWeekdays(ContractModel):
    """Zero-filled per-domain half-year/weekday directory with whole-scope values."""

    half_year_weekdays: list[WorkspaceHalfYearWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_half_weekday: WorkspaceHalfYearWeekdayCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceHalfYearWeekdayCount",
    "WorkspaceHalfYearWeekdayEntry",
    "WorkspaceHalfYearWeekdays",
]
