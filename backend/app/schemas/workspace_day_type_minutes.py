"""Authoritative workspace activity day-type/minute directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-type family answers "weekday or weekend", the minute family
"which UTC minute of the hour" — but neither gives their joint rhythm cross-tab:
"is each domain mostly active at minute 07 on weekdays, at minute 42 on weekends,
and so on". This directory fills that gap: a zero-filled, deterministic
per-domain 2×60 (weekday/weekend day type × UTC minute ``0``..``59``, 120 cells)
record-count distribution derived fresh from those authoritative feeds (no second
index to drift; removing the router leaves no collection behind). It completes the
day-type cross-tab row alongside the existing day-type × day-part, × hour and
× weekday directories.

Day types are the canonical ``WorkspaceDayType`` vocabulary (``weekday`` =
Monday-Friday, ``weekend`` = Saturday-Sunday, shared with ``/workspace/day-types``)
and minutes plain integers (``0``..``59``, emitted ascending, shared with
``/workspace/minutes``). Every cell is emitted in declaration order (day type
first, ``weekday`` before ``weekend``, then minute ascending) with a lowest-cell
tie-break; the whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceDayTypeMinutes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain


class WorkspaceDayTypeMinuteCount(ContractModel):
    """Record count for one day-type/UTC-minute cell in the window."""

    day_type: WorkspaceDayType
    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceDayTypeMinuteEntry(ContractModel):
    """Day-type/minute directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_type_minute: list[WorkspaceDayTypeMinuteCount] = Field(default_factory=list)
    peak_day_type_minute: WorkspaceDayTypeMinuteCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceDayTypeMinutes(ContractModel):
    """Zero-filled per-domain day-type/minute directory with whole-scope values."""

    day_type_minutes: list[WorkspaceDayTypeMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_type_minute: WorkspaceDayTypeMinuteCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayTypeMinuteCount",
    "WorkspaceDayTypeMinuteEntry",
    "WorkspaceDayTypeMinutes",
]
