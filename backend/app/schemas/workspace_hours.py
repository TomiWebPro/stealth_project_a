"""Authoritative workspace activity hour-of-day profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream
and a ``GET /{domain}/calendar`` daily activity view. The calendar family of
workspace directories answers "which date is each domain most active" (weekday,
month, season, day-type, …), but none answers "at which hour of the UTC day is
each domain most active". This directory fills that gap: a zero-filled,
deterministic per-domain 0..23 UTC-hour record-count distribution derived fresh
from those authoritative feeds (no second index to drift; removing the router
leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories so a client can reuse its filter chips. Hours
are plain integers (0..23, emitted in ascending order) with a canonical
lowest-hour-first tie-break for the peak/busiest labels. Every bucket is emitted
in declaration order; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain


class WorkspaceHourCount(ContractModel):
    """Record count for one UTC hour (0..23) within a domain's history window."""

    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceHourEntry(ContractModel):
    """Hour-of-day profile of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_hour: list[WorkspaceHourCount] = Field(default_factory=list)
    peak_hour: int | None = Field(default=None, ge=0, le=23)
    active_hours: int = Field(ge=0)


class WorkspaceHours(ContractModel):
    """Zero-filled per-domain hour-of-day directory with whole-scope values."""

    hours: list[WorkspaceHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_hour: int | None = Field(default=None, ge=0, le=23)
    generated_at: Timestamp


__all__ = [
    "WorkspaceHourCount",
    "WorkspaceHourEntry",
    "WorkspaceHours",
]
