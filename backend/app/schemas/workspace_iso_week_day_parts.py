"""Authoritative workspace activity ISO-week/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The ISO-week profile directory answers "which week of the year", the day-part
profile directory answers "which part of the day" — but neither gives the
ISO-week time-of-day cross-tab: "in which week of the year *and* which broad
part of the day is each domain most active". This directory fills that gap: a
zero-filled, deterministic per-domain 53×4 (``w01``..``w53`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution
derived fresh from those authoritative feeds (no second index to drift;
removing the router leaves no collection behind).

Weeks are the canonical ``WorkspaceWeek`` vocabulary (stable string keys
``w01``..``w53``, ISO week-of-year numbers, with ``w53`` only filling in years
that have 53 ISO weeks), shared with the ISO-week profile and heatmap
directories. Parts are the same 6-hour UTC bands as the day-part profile
directory (``WorkspaceDayPart``). Both are already shared with the other
workspace directories so a client can reuse its filter chips. Every cell is
emitted in declaration order (w01-first, night-first); the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceIsoWeekDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_weeks import WorkspaceWeek


class WorkspaceIsoWeekDayPartCount(ContractModel):
    """Record count for one ISO-week/day-part cell in the window."""

    week: WorkspaceWeek
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceIsoWeekDayPartEntry(ContractModel):
    """ISO-week/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_day_part: list[WorkspaceIsoWeekDayPartCount] = Field(default_factory=list)
    peak_week_day_part: WorkspaceIsoWeekDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceIsoWeekDayParts(ContractModel):
    """Zero-filled per-domain ISO-week/day-part directory with whole-scope values."""

    week_day_parts: list[WorkspaceIsoWeekDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_day_part: WorkspaceIsoWeekDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceIsoWeekDayPartCount",
    "WorkspaceIsoWeekDayPartEntry",
    "WorkspaceIsoWeekDayParts",
]
