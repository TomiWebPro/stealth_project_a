"""Authoritative workspace activity minute/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-type family already answers "weekday or weekend" and the minute family
"at which minute of the hour" — but neither gives their joint, finest-grained
weekly-rhythm cross-tab: "does a domain's activity in minute 17 fall on weekdays
or weekends?". This directory fills that gap: a zero-filled, deterministic
per-domain 60×2 (UTC minute-of-hour × weekday/weekend) record-count distribution
derived fresh from those authoritative feeds (no second index to drift; removing
the router leaves no collection behind). It completes the day-type cross-tab row
alongside the existing minute/hour, minute/day-part and minute/weekday directories.

Minutes are plain integers (0..59, emitted ascending) and ``WorkspaceDayType`` is
the canonical 1..2 vocabulary (``weekday`` Monday-Friday, ``weekend``
Saturday-Sunday) shared with their profile directories, so a client can reuse its
filter chips. Every cell is emitted in declaration order (minute first, then
day-type, so ``0`` before ``59`` and ``weekday`` before ``weekend``) with a
lowest-cell tie-break; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMinuteDayTypes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain


class WorkspaceMinuteDayTypeCount(ContractModel):
    """Record count for one UTC-minute/day-type cell in the window."""

    minute: int = Field(ge=0, le=59)
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceMinuteDayTypeEntry(ContractModel):
    """Minute/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_minute_day_type: list[WorkspaceMinuteDayTypeCount] = Field(default_factory=list)
    peak_minute_day_type: WorkspaceMinuteDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMinuteDayTypes(ContractModel):
    """Zero-filled per-domain minute/day-type directory with whole-scope values."""

    minute_day_types: list[WorkspaceMinuteDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_minute_day_type: WorkspaceMinuteDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMinuteDayTypeCount",
    "WorkspaceMinuteDayTypeEntry",
    "WorkspaceMinuteDayTypes",
]
