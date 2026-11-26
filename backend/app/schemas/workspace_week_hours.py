"""Authoritative workspace activity week-hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the weekday/hour/day-part/minute
directories answer one axis of "when" each. None answers the two-dimensional
question "on which weekday *and* at which UTC hour is each domain most active" —
the weekly activity heatmap a command-center client needs to schedule work. This
directory fills that gap: a zero-filled, deterministic per-domain 7×24 (Monday
first, hour ascending) record-count distribution derived fresh from those
authoritative feeds (no second index to drift; removing the router leaves no
collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceWeekday`` is the single
Monday-first weekday vocabulary shared with the weekday directory, so a client
can reuse its filter chips. Hours are plain integers (0..23). Every cell is
emitted in declaration order; the whole-scope values describe the whole filtered
scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceWeekHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceWeekHourCount(ContractModel):
    """Record count for one Monday-first weekday/UTC-hour cell in the window."""

    weekday: WorkspaceWeekday
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceWeekHourEntry(ContractModel):
    """Week-hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_week_hour: list[WorkspaceWeekHourCount] = Field(default_factory=list)
    peak_week_hour: WorkspaceWeekHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceWeekHours(ContractModel):
    """Zero-filled per-domain week-hour directory with whole-scope values."""

    week_hours: list[WorkspaceWeekHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week_hour: WorkspaceWeekHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekHourCount",
    "WorkspaceWeekHourEntry",
    "WorkspaceWeekHours",
]
