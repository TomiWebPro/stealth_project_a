"""Authoritative workspace activity quarter/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The quarter profile directory answers "which quarter of the year", the minute
profile directory "which UTC minute of the hour" — but neither gives their joint
rhythm cross-tab: "is each domain mostly active at minute 07 of Q1, at minute 42
of Q3, and so on". This directory fills that gap: a zero-filled, deterministic
per-domain 4×60 (``q1``..``q4`` × UTC minute ``0``..``59``, 240 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind). It completes the minute
cross-tab row alongside the existing quarter/hour, quarter/day-part,
quarter/weekday and quarter/day-type directories.

Quarters are the canonical ``WorkspaceQuarter`` vocabulary (stable string keys
``q1``..``q4``, calendar quarters, not fiscal ones) and minutes plain integers
(``0``..``59``, emitted ascending), both already shared with their profile
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (q1 first, then minute ascending) with a lowest-cell tie-break;
the whole-scope values describe the whole filtered scope and are never bounded by
the domain filter.

Mirrors ``frontend/src/types/workspaceQuarterMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_quarters import WorkspaceQuarter


class WorkspaceQuarterMinuteCount(ContractModel):
    """Record count for one calendar-quarter/UTC-minute cell in the window."""

    quarter: WorkspaceQuarter
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceQuarterMinuteEntry(ContractModel):
    """Quarter/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_quarter_minute: list[WorkspaceQuarterMinuteCount] = Field(default_factory=list)
    peak_quarter_minute: WorkspaceQuarterMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceQuarterMinutes(ContractModel):
    """Zero-filled per-domain quarter/minute directory with whole-scope values."""

    quarter_minutes: list[WorkspaceQuarterMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_quarter_minute: WorkspaceQuarterMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceQuarterMinuteCount",
    "WorkspaceQuarterMinuteEntry",
    "WorkspaceQuarterMinutes",
]
