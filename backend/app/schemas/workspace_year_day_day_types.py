"""Authoritative workspace activity day-of-year/day-type directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The day-of-year profile answers "which day of the year", the day-type profile
"weekday or weekend" — but neither gives the day-of-year × day-type cross-tab:
"is each domain mostly active on d001 on weekdays, on d200 on weekends, and so
on". This directory fills that gap: a zero-filled, deterministic per-domain
366×2 (``d001``..``d366`` × weekday/weekend) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind). It completes the day-type cross-tab row
alongside the existing year-day/hour, year-day/day-part and year-day/weekday
directories.

Days use whole-year ``tm_yday`` numbering (``d001``..``d366``, stable string keys
shared with the day-of-year profile directory; ``d366`` only fills on a leap
day). Day types are the ``WorkspaceDayType`` vocabulary (``weekday``
Monday-Friday, ``weekend`` Saturday-Sunday), shared with the day-type profile
directory. Both vocabularies are already shared with the other workspace
directories so a client can reuse its filter chips. Every cell is emitted in
declaration order (day-of-year first, then weekday before weekend) with a
lowest-cell tie-break; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYearDayDayTypes.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_day_types import WorkspaceDayType
from .workspace_domains import WorkspaceDomain
from .workspace_year_days import WorkspaceYearDay


class WorkspaceYearDayDayTypeCount(ContractModel):
    """Record count for one day-of-year/day-type cell in the window."""

    day: WorkspaceYearDay
    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceYearDayDayTypeEntry(ContractModel):
    """Day-of-year/day-type directory of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_year_day_day_type: list[WorkspaceYearDayDayTypeCount] = Field(default_factory=list)
    peak_year_day_day_type: WorkspaceYearDayDayTypeCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceYearDayDayTypes(ContractModel):
    """Zero-filled per-domain day-of-year/day-type directory with whole-scope values."""

    year_day_day_types: list[WorkspaceYearDayDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year_day_day_type: WorkspaceYearDayDayTypeCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYearDayDayTypeCount",
    "WorkspaceYearDayDayTypeEntry",
    "WorkspaceYearDayDayTypes",
]
