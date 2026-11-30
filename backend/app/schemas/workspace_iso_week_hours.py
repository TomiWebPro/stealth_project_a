"""Authoritative workspace activity ISO-week/hour directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile directory answers "which ISO week of the year", the
hour-of-day directory "which UTC hour" — but neither gives their joint rhythm
cross-tab: "is each domain mostly active at hour 07 of w01, at hour 18 of w30,
and so on". This directory fills that gap: a zero-filled, deterministic
per-domain 53×24 (``w01``..``w53`` ISO week-of-year × UTC hour ``0``..``23``,
1272 cells) record-count distribution derived fresh from those authoritative
feeds (no second index to drift; removing the router leaves no collection
behind). It completes the hour cross-tab row alongside the
year/half-year/season/quarter/month/week-of-month/.../hour directories.

Weeks are the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks) and hours plain integers (``0``..``23``, emitted
ascending), both already shared with their profile directories so a client can
reuse its filter chips. Every cell is emitted in declaration order (w01 first,
then hour ascending) with a lowest-cell tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekHourCount(ContractModel):
    """Record count for one ISO-week/UTC-hour cell in the window."""

    week: WorkspaceWeek
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceIsoWeekHourEntry(ContractModel):
    """ISO-week/hour directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_hour: list[WorkspaceIsoWeekHourCount] = Field(default_factory=list)
    peak_week_hour: WorkspaceIsoWeekHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekHours(ContractModel):
    """Zero-filled per-domain ISO-week/hour directory with whole-scope values."""

    week_hours: list[WorkspaceIsoWeekHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_hour: WorkspaceIsoWeekHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekHourCount",
    "WorkspaceIsoWeekHourEntry",
    "WorkspaceIsoWeekHours",
]
