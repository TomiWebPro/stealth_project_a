"""Authoritative workspace activity season/hour heatmap directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family answers "which date", the time-axis directories answer one
axis of "when" each, and the week-hour/month-hour/quarter-hour/year-hour/
month-day-hour/year-week-hour directories cross weekday, month, quarter,
relative year, day-of-month and ISO week with UTC hour. None answers "in which
meteorological season *and* at which UTC hour is each domain most active" — a
coarse seasonality time-of-day heatmap a command-center client needs. This
directory fills that gap: a zero-filled, deterministic per-domain 4×24
(``spring``..``winter`` first, hour ascending) record-count distribution derived
fresh from those authoritative feeds (no second index to drift; removing the
router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace directories, and ``WorkspaceSeason`` is the single
``spring``/``summer``/``autumn``/``winter`` vocabulary using meteorological
(whole-month) boundaries shared with the season directory, so a client can
reuse its filter chips. Hours are plain integers (0..23). Every cell is emitted
in declaration order; the whole-scope values describe the whole filtered scope
and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceSeasonHours.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain
from .workspace_seasons import WorkspaceSeason


class WorkspaceSeasonHourCount(ContractModel):
    """Record count for one season/UTC-hour cell in the window."""

    season: WorkspaceSeason
    hour: int = Field(ge=0, le=23)
    count: int = Field(ge=0)


class WorkspaceSeasonHourEntry(ContractModel):
    """Season/hour heatmap of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_season_hour: list[WorkspaceSeasonHourCount] = Field(default_factory=list)
    peak_season_hour: WorkspaceSeasonHourCount | None = None
    active_cells: int = Field(ge=0)


class WorkspaceSeasonHours(ContractModel):
    """Zero-filled per-domain season/hour directory with whole-scope values."""

    season_hours: list[WorkspaceSeasonHourEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_season_hour: WorkspaceSeasonHourCount | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceSeasonHourCount",
    "WorkspaceSeasonHourEntry",
    "WorkspaceSeasonHours",
]
