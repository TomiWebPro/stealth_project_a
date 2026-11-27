"""Authoritative workspace activity quarter/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The quarter profile directory answers "which calendar quarter", the day-part
profile directory answers "which part of the day" — but neither gives the
quarterly time-of-day cross-tab: "in which calendar quarter *and* which broad
part of the day is each domain most active". This directory fills that gap: a
zero-filled, deterministic per-domain 4×4 (``q1``..``q4`` ×
``night``/``morning``/``afternoon``/``evening``) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

Quarters are the canonical ``WorkspaceQuarter`` vocabulary (calendar Q1..Q4, not
fiscal) shared with the quarter profile/heatmap directories, and parts are the
same 6-hour UTC bands as the day-part profile directory (``WorkspaceDayPart``),
both already shared with the other workspace directories so a client can reuse
its filter chips. Every cell is emitted in declaration order (Q1-first,
night-first); the whole-scope values describe the whole filtered scope and are
never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceQuarterDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain
from .workspace_quarters import WorkspaceQuarter


class WorkspaceQuarterDayPartCount(ContractModel):
    """Record count for one calendar-quarter/day-part cell in the window."""

    quarter: WorkspaceQuarter
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceQuarterDayPartEntry(ContractModel):
    """Quarter/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_quarter_day_part: list[WorkspaceQuarterDayPartCount] = Field(default_factory=list)
    peak_quarter_day_part: WorkspaceQuarterDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceQuarterDayParts(ContractModel):
    """Zero-filled per-domain quarter/day-part directory with whole-scope values."""

    quarter_day_parts: list[WorkspaceQuarterDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_quarter_day_part: WorkspaceQuarterDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceQuarterDayPartCount",
    "WorkspaceQuarterDayPartEntry",
    "WorkspaceQuarterDayParts",
]
