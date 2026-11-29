"""Authoritative workspace activity half-year/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The half-year profile directory answers "which half of the year", the day-type
profile directory "weekday or weekend" — but neither gives their joint
rhythm cross-tab: "does a domain's activity in h1 fall on weekdays or weekends?".
This directory fills that gap: a zero-filled, deterministic per-domain 2×2
(``h1``/``h2`` × weekday/weekend) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind). It completes the day-type cross-tab row alongside the
existing half-year/hour, half-year/day-part and half-year/weekday directories.

Halves are the canonical ``WorkspaceHalfYear`` vocabulary (stable string keys
``h1``..``h2``, whole-month boundaries: h1 January-June, h2 July-December) and
``WorkspaceDayType`` the canonical 1..2 vocabulary (``weekday`` Monday-Friday,
``weekend`` Saturday-Sunday) shared with their profile directories, so a client
can reuse its filter chips. Every cell is emitted in declaration order (h1
first, then day-type, so ``weekday`` before ``weekend``) with a lowest-cell
tie-break; the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceHalfYearDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_half_years import WorkspaceHalfYear


class WorkspaceHalfYearDayTypeCount(ContractModel):
    """Record count for one half-year/day-type cell in the window."""

    half: WorkspaceHalfYear
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceHalfYearDayTypeEntry(ContractModel):
    """Half-year/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_half_day_type: list[WorkspaceHalfYearDayTypeCount] = Field(default_factory=list)
    peak_half_day_type: WorkspaceHalfYearDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceHalfYearDayTypes(ContractModel):
    """Zero-filled per-domain half-year/day-type directory with whole-scope values."""

    half_day_types: list[WorkspaceHalfYearDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_half_day_type: WorkspaceHalfYearDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceHalfYearDayTypeCount",
    "WorkspaceHalfYearDayTypeEntry",
    "WorkspaceHalfYearDayTypes",
]
