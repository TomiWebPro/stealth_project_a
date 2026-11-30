"""Authoritative workspace activity ISO-week/month directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile answers "which week of the year", and the month profile
"which month of the year" — but neither gives their joint cross-tab: "does a
domain's activity in ISO week w07 tend to fall in March or November?". This
directory fills that gap in the ISO-week family (alongside the existing
ISO-week/day-part, day-type, weekday, hour, minute and week-of-month
directories): a zero-filled, deterministic per-domain 53×12
(``w01``..``w53`` ISO week-of-year × ``jan``..``dec`` month, 636 cells)
record-count distribution derived fresh from those authoritative feeds (no
second index to drift; removing the router leaves no collection behind).

Weeks use the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and months the canonical January-first ``WorkspaceMonth``
vocabulary (``jan``..``dec``), both already shared with their profile directories
so a client can reuse its filter chips. Every cell is emitted in declaration
order (ISO week first, then month; ``w01`` before ``w53`` and ``jan`` before
``dec``) with a lowest-cell tie-break; the whole-scope values describe the whole
filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekMonths.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_months import WorkspaceMonth
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekMonthCount(ContractModel):
    """Record count for one ISO-week/month cell in the window."""

    iso_week: WorkspaceWeek
    month: WorkspaceMonth
    count: int = Field(ge=0)


class WorkspaceIsoWeekMonthEntry(ContractModel):
    """ISO-week/month directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_iso_week_month: list[WorkspaceIsoWeekMonthCount] = Field(
        default_factory=list
    )
    peak_iso_week_month: WorkspaceIsoWeekMonthCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekMonths(ContractModel):
    """Zero-filled per-domain ISO-week/month directory with whole-scope values."""

    iso_week_months: list[WorkspaceIsoWeekMonthEntry] = Field(
        default_factory=list
    )
    total_records: int = Field(ge=0)
    busiest_iso_week_month: WorkspaceIsoWeekMonthCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekMonthCount",
    "WorkspaceIsoWeekMonthEntry",
    "WorkspaceIsoWeekMonths",
]
