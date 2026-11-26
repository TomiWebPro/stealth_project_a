"""Authoritative workspace activity day-type/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The time-axis directories answer one axis of "when" each, and the
week-hour/month-hour/quarter-hour/year-hour/month-day-hour/year-week-hour/
season-hour/half-year-hour/year-day-hour directories cross a calendar axis with
UTC hour. None answers "is each domain mostly active on weekdays or weekends,
and at which UTC hour" — a coarse, calendar-independent time-of-day heatmap a
command-center client needs. This directory fills that gap: a zero-filled,
deterministic per-domain 2×24 (``weekday``/``weekend`` first, hour ascending)
record-count distribution derived fresh from those authoritative feeds (no
second index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceDayType`` is the single
``weekday`` (Monday-Friday) / ``weekend`` (Saturday-Sunday) vocabulary shared
with the day-type profile directory, so a client can reuse its filter chips.
Hours are plain integers (0..23). Every cell is emitted in declaration order;
the whole-scope values describe the whole filtered scope and are never bounded
by the domain filter.

Mirrors ``frontend/src/types/workspaceDayTypeHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain


class WorkspaceDayTypeHourCount(ContractModel):
    """Record count for one day-type/UTC-hour cell in the window."""

    day_type: WorkspaceDayType
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceDayTypeHourEntry(ContractModel):
    """Day-type/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_type_hour: list[WorkspaceDayTypeHourCount] = Field(default_factory=list)
    peak_day_type_hour: WorkspaceDayTypeHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceDayTypeHours(ContractModel):
    """Zero-filled per-domain day-type/hour directory with whole-scope values."""

    day_type_hours: list[WorkspaceDayTypeHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_type_hour: WorkspaceDayTypeHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayTypeHourCount",
    "WorkspaceDayTypeHourEntry",
    "WorkspaceDayTypeHours",
]
