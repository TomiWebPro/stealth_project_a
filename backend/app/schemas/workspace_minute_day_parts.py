"""Authoritative workspace activity minute/day-part directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The minute-of-hour profile answers "at which minute" and the day-part profile
"in which broad part of the day" — but neither answers "which minute *and*
day-part together" at a planning-friendly resolution. This directory fills that
gap: a zero-filled, deterministic per-domain 60×4 (minute 0..59 ×
night/morning/afternoon/evening) record-count distribution derived fresh from
those authoritative feeds (no second index to drift; removing the router leaves
no collection behind).

Minutes are plain integers 0..59, shared with the minute-of-hour profile
directory; parts are the same canonical 6-hour UTC ``WorkspaceDayPart`` bands as
the day-part profile and the other day-part cross-tab directories, so a client
can reuse its day-part filter chips. Every cell is emitted in declaration order
(minute-ascending, night-first); the whole-scope values describe the whole
filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMinuteDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain


class WorkspaceMinuteDayPartCount(ContractModel):
    """Record count for one minute/day-part cell in the window."""

    minute: int = Field(ge=0, le=59)
    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceMinuteDayPartEntry(ContractModel):
    """Minute/day-part heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_minute_day_part: list[WorkspaceMinuteDayPartCount] = Field(default_factory=list)
    peak_minute_day_part: WorkspaceMinuteDayPartCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMinuteDayParts(ContractModel):
    """Zero-filled per-domain minute/day-part directory with whole-scope values."""

    minute_day_parts: list[WorkspaceMinuteDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_minute_day_part: WorkspaceMinuteDayPartCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMinuteDayPartCount",
    "WorkspaceMinuteDayPartEntry",
    "WorkspaceMinuteDayParts",
]
