"""Authoritative workspace activity day-type/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-type family answers "weekday or weekend", the day-part family "which
broad part of the day", and the weekday/day-part directory answers "which
weekday *and* part together" at a seven-day resolution — but none gives the
coarsest planning cross-tab: "is each domain mostly active on weekday or weekend
mornings/afternoons/evenings/nights". This directory fills that gap: a
zero-filled, deterministic per-domain 2×4 (``weekday``/``weekend`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution
derived fresh from those authoritative feeds (no second index to drift;
removing the router leaves no collection behind).

Day types are the canonical Monday-Friday/Saturday-Sunday ``WorkspaceDayType``
vocabulary and parts are the same 6-hour UTC bands as the day-part profile
directory (``WorkspaceDayPart``), both already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order with a weekday-first/night-first/lowest-cell tie-break; the
whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceDayTypeDayParts.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain


class WorkspaceDayTypeDayPartCount(ContractModel):
    """Record count for one day-type/day-part cell in the window."""

    day_type: WorkspaceDayType
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceDayTypeDayPartEntry(ContractModel):
    """Day-type/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_type_day_part: list[WorkspaceDayTypeDayPartCount] = Field(default_factory=list)
    peak_day_type_day_part: WorkspaceDayTypeDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceDayTypeDayParts(ContractModel):
    """Zero-filled per-domain day-type/day-part directory with whole-scope values."""

    day_type_day_parts: list[WorkspaceDayTypeDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_type_day_part: WorkspaceDayTypeDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayTypeDayPartCount",
    "WorkspaceDayTypeDayPartEntry",
    "WorkspaceDayTypeDayParts",
]
