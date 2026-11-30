"""Authoritative workspace activity ISO-week/quarter directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile answers "which week of the year", and the quarter profile
"which calendar quarter" — but neither gives their joint cross-tab: "does a
domain's activity in ISO week w07 tend to fall in Q1 or Q3?". This directory
fills that gap in the ISO-week family (alongside the existing ISO-week/day-part,
day-type, weekday, hour, minute, week-of-month and month directories): a
zero-filled, deterministic per-domain 53×4 (``w01``..``w53`` ISO week-of-year ×
``q1``..``q4`` calendar quarter, 212 cells) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

Weeks use the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and quarters the canonical ``WorkspaceQuarter``
vocabulary (``q1``..``q4``, calendar not fiscal), both already shared with their
profile directories so a client can reuse its filter chips. Every cell is emitted
in declaration order (ISO week first, then quarter; ``w01`` before ``w53`` and
``q1`` before ``q4``) with a lowest-cell tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekQuarters.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_quarters import WorkspaceQuarter
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekQuarterCount(ContractModel):
    """Record count for one ISO-week/quarter cell in the window."""

    iso_week: WorkspaceWeek
    quarter: WorkspaceQuarter
    count: int = Field(ge=0)


class WorkspaceIsoWeekQuarterEntry(ContractModel):
    """ISO-week/quarter directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_iso_week_quarter: list[WorkspaceIsoWeekQuarterCount] = Field(
        default_factory=list
    )
    peak_iso_week_quarter: WorkspaceIsoWeekQuarterCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekQuarters(ContractModel):
    """Zero-filled per-domain ISO-week/quarter directory with whole-scope values."""

    iso_week_quarters: list[WorkspaceIsoWeekQuarterEntry] = Field(
        default_factory=list
    )
    total_records: int = Field(ge=0)
    busiest_iso_week_quarter: WorkspaceIsoWeekQuarterCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekQuarterCount",
    "WorkspaceIsoWeekQuarterEntry",
    "WorkspaceIsoWeekQuarters",
]
