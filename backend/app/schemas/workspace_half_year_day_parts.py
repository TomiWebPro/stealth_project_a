"""Authoritative workspace activity half-year/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The half-year profile directory answers "which half of the year", the day-part
profile directory answers "which part of the day" — but neither gives the
half-year time-of-day cross-tab: "in which half of the year *and* which broad
part of the day is each domain most active". This directory fills that gap: a
zero-filled, deterministic per-domain 2×4 (``h1``/``h2`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution
derived fresh from those authoritative feeds (no second index to drift;
removing the router leaves no collection behind).

Halves are the canonical ``WorkspaceHalfYear`` vocabulary (stable string keys
``h1``..``h2``, whole-month boundaries: h1 January-June, h2 July-December),
shared with the half-year profile/heatmap directories and deliberately distinct
from quarters and meteorological seasons. Parts are the same 6-hour UTC bands
as the day-part profile directory (``WorkspaceDayPart``). Both are already
shared with the other workspace directories so a client can reuse its filter
chips. Every cell is emitted in declaration order (h1-first, night-first); the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceHalfYearDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_half_years import WorkspaceHalfYear


class WorkspaceHalfYearDayPartCount(ContractModel):
    """Record count for one half-year/day-part cell in the window."""

    half: WorkspaceHalfYear
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceHalfYearDayPartEntry(ContractModel):
    """Half-year/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_half_day_part: list[WorkspaceHalfYearDayPartCount] = Field(default_factory=list)
    peak_half_day_part: WorkspaceHalfYearDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceHalfYearDayParts(ContractModel):
    """Zero-filled per-domain half-year/day-part directory with whole-scope values."""

    half_day_parts: list[WorkspaceHalfYearDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_half_day_part: WorkspaceHalfYearDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceHalfYearDayPartCount",
    "WorkspaceHalfYearDayPartEntry",
    "WorkspaceHalfYearDayParts",
]
