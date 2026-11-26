"""Authoritative workspace activity quarter-hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the weekday/hour/day-part/minute
directories answer one axis of "when" each, and the week-hour/month-hour
directories cross weekday × hour and month × hour. None answers "in which
calendar quarter *and* at which UTC hour is each domain most active" — a
coarse seasonal time-of-day heatmap a command-center client needs to plan
recurring work. This directory fills that gap: a zero-filled, deterministic
per-domain 4×24 (Q1-first, hour ascending) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceQuarter`` is the single Q1..Q4
calendar-quarter vocabulary shared with the quarter directory, so a client can
reuse its filter chips. Hours are plain integers (0..23). Every cell is emitted
in declaration order; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceQuarterHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_quarters import WorkspaceQuarter


class WorkspaceQuarterHourCount(ContractModel):
    """Record count for one calendar-quarter/UTC-hour cell in the window."""

    quarter: WorkspaceQuarter
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceQuarterHourEntry(ContractModel):
    """Quarter-hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_quarter_hour: list[WorkspaceQuarterHourCount] = Field(default_factory=list)
    peak_quarter_hour: WorkspaceQuarterHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceQuarterHours(ContractModel):
    """Zero-filled per-domain quarter-hour directory with whole-scope values."""

    quarter_hours: list[WorkspaceQuarterHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_quarter_hour: WorkspaceQuarterHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceQuarterHourCount",
    "WorkspaceQuarterHourEntry",
    "WorkspaceQuarterHours",
]
