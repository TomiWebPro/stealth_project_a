"""Authoritative workspace activity ISO-week/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile directory answers "which ISO week of the year", the minute
profile directory "which UTC minute of the hour" — but neither gives their joint
rhythm cross-tab: "is each domain mostly active at minute 07 of w01, at minute
42 of w30, and so on". This directory fills that gap: a zero-filled,
deterministic per-domain 53×60 (``w01``..``w53`` ISO week-of-year × UTC minute
``0``..``59``, 3180 cells) record-count distribution derived fresh from those
authoritative feeds (no second index to drift; removing the router leaves no
collection behind). It completes the minute cross-tab row alongside the
year/half-year/season/quarter/month/minute directories.

Weeks are the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and minutes plain integers (``0``..``59``, emitted
ascending), both already shared with their profile directories so a client can
reuse its filter chips. Every cell is emitted in declaration order (w01 first,
then minute ascending) with a lowest-cell tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekMinuteCount(ContractModel):
    """Record count for one ISO-week/UTC-minute cell in the window."""

    week: WorkspaceWeek
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceIsoWeekMinuteEntry(ContractModel):
    """ISO-week/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_minute: list[WorkspaceIsoWeekMinuteCount] = Field(default_factory=list)
    peak_week_minute: WorkspaceIsoWeekMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekMinutes(ContractModel):
    """Zero-filled per-domain ISO-week/minute directory with whole-scope values."""

    week_minutes: list[WorkspaceIsoWeekMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_minute: WorkspaceIsoWeekMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekMinuteCount",
    "WorkspaceIsoWeekMinuteEntry",
    "WorkspaceIsoWeekMinutes",
]
