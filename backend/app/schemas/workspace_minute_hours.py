"""Authoritative workspace activity minute/hour directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The minute-of-hour profile directory answers "which UTC minute", and the hour-of-day
profile directory "which UTC hour" — but neither gives the minute × hour cross-tab:
"is each domain mostly active at minute 07 of hour 14, at minute 42 of hour 09,
and so on". This directory fills that gap: a zero-filled, deterministic per-domain
60×24 (UTC minute ``0``..``59`` × UTC hour ``0``..``23``, 1440 cells) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Minutes and hours are plain integers (``0``..``59`` and ``0``..``23``, emitted in
ascending order) matching their profile directories, so a client can reuse their
filter chips. Every cell is emitted in declaration order (minute first, then hour;
lowest-cell tie-break); the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMinuteHours.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain


class WorkspaceMinuteHourCount(ContractModel):
    """Record count for one UTC-minute/hour cell in the window."""

    minute: int = Field(ge=0, le=59)
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceMinuteHourEntry(ContractModel):
    """Minute/hour directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_minute_hour: list[WorkspaceMinuteHourCount] = Field(default_factory=list)
    peak_minute_hour: WorkspaceMinuteHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceMinuteHours(ContractModel):
    """Zero-filled per-domain minute/hour directory with whole-scope values."""

    minute_hours: list[WorkspaceMinuteHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_minute_hour: WorkspaceMinuteHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMinuteHourCount",
    "WorkspaceMinuteHourEntry",
    "WorkspaceMinuteHours",
]
