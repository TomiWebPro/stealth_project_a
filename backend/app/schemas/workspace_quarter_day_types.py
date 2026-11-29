"""Authoritative workspace activity quarter/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The quarter family already answers "which quarter of the year" and the day-type
family "weekday or weekend" — but neither gives their joint quarterly-rhythm
cross-tab: "does a domain's activity in Q3 fall on weekdays or weekends?".
This directory fills that gap: a zero-filled, deterministic per-domain 4×2
(calendar quarter × weekday/weekend) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind). It completes the day-type cross-tab row alongside the
existing quarter/hour, quarter/day-part and quarter/weekday directories.

Quarters are the canonical Q1..Q4 ``WorkspaceQuarter`` vocabulary (calendar
quarters, not fiscal ones) and ``WorkspaceDayType`` is the canonical 1..2
vocabulary (``weekday`` Monday-Friday, ``weekend`` Saturday-Sunday) shared with
their profile directories, so a client can reuse its filter chips. Every cell is
emitted in declaration order (quarter first, then day-type, so ``q1`` before
``q4`` and ``weekday`` before ``weekend``) with a lowest-cell tie-break; the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceQuarterDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_quarters import WorkspaceQuarter


class WorkspaceQuarterDayTypeCount(ContractModel):
    """Record count for one quarter/day-type cell in the window."""

    quarter: WorkspaceQuarter
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceQuarterDayTypeEntry(ContractModel):
    """Quarter/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_quarter_day_type: list[WorkspaceQuarterDayTypeCount] = Field(default_factory=list)
    peak_quarter_day_type: WorkspaceQuarterDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceQuarterDayTypes(ContractModel):
    """Zero-filled per-domain quarter/day-type directory with whole-scope values."""

    quarter_day_types: list[WorkspaceQuarterDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_quarter_day_type: WorkspaceQuarterDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceQuarterDayTypeCount",
    "WorkspaceQuarterDayTypeEntry",
    "WorkspaceQuarterDayTypes",
]
