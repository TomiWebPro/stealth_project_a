"""Authoritative workspace activity day-part/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The time-axis directories answer one axis of "when" each, and the
week-hour/month-hour/quarter-hour/year-hour/month-day-hour/year-week-hour/
season-hour/half-year-hour/year-day-hour/day-type-hour directories cross a
calendar axis with UTC hour. None answers "does each domain do its work at
night, in the morning, in the afternoon or in the evening, and at which UTC
hour" — a coarse, planning-friendly time-of-day heatmap. This directory fills
that gap: a zero-filled, deterministic per-domain 4×24 (``night``/``morning``/
``afternoon``/``evening`` first, hour ascending) record-count distribution
derived fresh from those authoritative feeds (no second index to drift;
removing the router leaves no collection behind).

Parts are the same 6-hour UTC bands as the day-part profile directory:
``night`` (00:00-05:59), ``morning`` (06:00-11:59), ``afternoon`` (12:00-17:59),
``evening`` (18:00-23:59). The canonical ``WorkspaceDomain`` literal is the
single vocabulary shared with the other workspace directories, and
``WorkspaceDayPart`` is the single part vocabulary shared with the day-part
profile directory, so a client can reuse its filter chips. Hours are plain
integers (0..23). Every cell is emitted in declaration order with a
night-first/lowest-hour tie-break; the whole-scope values describe the whole
filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceDayPartHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_parts import WorkspaceDayPart
from .workspace_domains import WorkspaceDomain


class WorkspaceDayPartHourCount(ContractModel):
    """Record count for one day-part/UTC-hour cell in the window."""

    part: WorkspaceDayPart
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceDayPartHourEntry(ContractModel):
    """Day-part/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_day_part_hour: list[WorkspaceDayPartHourCount] = Field(default_factory=list)
    peak_day_part_hour: WorkspaceDayPartHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceDayPartHours(ContractModel):
    """Zero-filled per-domain day-part/hour directory with whole-scope values."""

    day_part_hours: list[WorkspaceDayPartHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_part_hour: WorkspaceDayPartHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayPartHourCount",
    "WorkspaceDayPartHourEntry",
    "WorkspaceDayPartHours",
]
