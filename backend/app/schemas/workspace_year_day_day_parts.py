"""Authoritative workspace activity day-of-year/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-year profile directory answers "which day of the year", the day-of-year
hour heatmap answers "which day and which UTC hour", and the relative-year
day-part directory answers "which relative year *and* part of the day" — but none
gives the leap-day-aware annual time-of-day cross-tab: "on which day of the year
*and* in which broad part of the day is each domain most active". This directory
fills that gap: a zero-filled, deterministic per-domain 366×4
(``d001``..``d366`` × ``night``/``morning``/``afternoon``/``evening``) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Days are the canonical ``WorkspaceYearDay`` vocabulary (``d001``..``d366``, stable
string keys so the wire vocabulary is identical on both sides; ``d366`` only fills
on a leap day via whole-year ``tm_yday`` numbering), shared with the day-of-year
profile and hour-heatmap directories. Parts are the same 6-hour UTC bands as the
day-part profile directory (``WorkspaceDayPart``). Both are already shared with
the other workspace directories so a client can reuse its filter chips. Every
cell is emitted in declaration order (d001-first, night-first); the whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceYearDayDayParts.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_year_days import WorkspaceYearDay


class WorkspaceYearDayDayPartCount(ContractModel):
    """Record count for one day-of-year/day-part cell in the window."""

    day: WorkspaceYearDay
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceYearDayDayPartEntry(ContractModel):
    """Day-of-year/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_day_day_part: list[WorkspaceYearDayDayPartCount] = Field(default_factory=list)
    peak_year_day_day_part: WorkspaceYearDayDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearDayDayParts(ContractModel):
    """Zero-filled per-domain day-of-year/day-part directory with whole-scope values."""

    year_day_day_parts: list[WorkspaceYearDayDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_day_day_part: WorkspaceYearDayDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearDayDayPartCount",
    "WorkspaceYearDayDayPartEntry",
    "WorkspaceYearDayDayParts",
]
