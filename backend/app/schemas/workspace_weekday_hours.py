"""Authoritative workspace activity weekday/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The weekday profile directory answers "which day of the week", the hour-of-day
directory "at which UTC hour", and the day-part directory "in which broad part
of the day" — but none answers "which weekday *and* UTC hour together" at a
planning-friendly resolution. This directory fills that gap: a zero-filled,
deterministic per-domain 7×24 (``mon``..``sun`` × hour 0..23) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Weekdays are the canonical Monday-first ``WorkspaceWeekday`` vocabulary shared
with the weekday profile/day-part directories; hours are plain integers 0..23,
shared with the other hour heatmap directories. Every cell is emitted in
declaration order (Monday-first, hour-ascending); the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceWeekdayHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_weekdays import WorkspaceWeekday


class WorkspaceWeekdayHourCount(ContractModel):
    """Record count for one weekday/UTC-hour cell in the window."""

    weekday: WorkspaceWeekday
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceWeekdayHourEntry(ContractModel):
    """Weekday/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_weekday_hour: list[WorkspaceWeekdayHourCount] = Field(default_factory=list)
    peak_weekday_hour: WorkspaceWeekdayHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceWeekdayHours(ContractModel):
    """Zero-filled per-domain weekday/hour directory with whole-scope values."""

    weekday_hours: list[WorkspaceWeekdayHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_weekday_hour: WorkspaceWeekdayHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekdayHourCount",
    "WorkspaceWeekdayHourEntry",
    "WorkspaceWeekdayHours",
]
