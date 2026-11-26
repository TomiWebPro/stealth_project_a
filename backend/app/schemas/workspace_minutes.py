"""Authoritative workspace activity minute-of-hour profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family of workspace directories answers "which date is each domain
most active" (weekday, month, season, day-type, …), the hour directory answers
"at which UTC hour", and the day-part directory answers "in which broad part of
the day". None answers "at which minute of the hour" — the finest repeatable
time signal the feeds carry. This directory fills that gap: a zero-filled,
deterministic per-domain 0..59 UTC-minute record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories so a client can reuse its filter chips. Minutes
are plain integers (0..59, emitted in ascending order) with a canonical
lowest-minute-first tie-break for the peak/busiest labels. Every bucket is
emitted in declaration order; the whole-scope values describe the whole filtered
scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMinutes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain


class WorkspaceMinuteCount(ContractModel):
    """Record count for one UTC minute (0..59) within a domain's history window."""

    minute: int = Field(ge=0, le=59)
    count: int = Field(ge=0)


class WorkspaceMinuteEntry(ContractModel):
    """Minute-of-hour profile of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_minute: list[WorkspaceMinuteCount] = Field(default_factory=list)
    peak_minute: int | None = Field(default=None, ge=0, le=59)
    active_minutes: int = Field(ge=0)


class WorkspaceMinutes(ContractModel):
    """Zero-filled per-domain minute-of-hour directory with whole-scope values."""

    minutes: list[WorkspaceMinuteEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_minute: int | None = Field(default=None, ge=0, le=59)
    generated_at: Timestamp


__all__ = [
    "WorkspaceMinuteCount",
    "WorkspaceMinuteEntry",
    "WorkspaceMinutes",
]
