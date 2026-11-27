"""Authoritative workspace activity year/day-part directory repository.

The directory aggregates the canonical per-domain ``feed`` derivations so it
cannot drift: every record timestamp is read verbatim from a domain's own
``/{domain}/feed`` items (which ultimately come from that domain's authoritative
store), so removing the router leaves no second index behind. All reads are
fresh on every call.

Each feed item contributes one record to the UTC (relative year, day-part) cell
of its canonical record timestamp. Relative years are anchored on the response
clock: ``y0`` is the anchor's calendar year, ``y1`` the year before it, through
``y3`` (the 1095-day maximum window spans at most four calendar years), and parts
are the same 6-hour UTC bands as the day-part profile directory. ``peak_year_day_part``
is the cell with the highest count (ties broken by y0-first then night-first /
lowest cell, ``None`` when the domain has no activity), ``active_cells`` is the
distinct populated cell count, and the whole-scope ``total_records``/
``busiest_year_day_part`` describe the whole filtered scope and are never bounded
by the domain filter. Every canonical domain is emitted in declaration order with
16 zero-filled cells. An optional ``domain`` narrows to one domain; an optional
``project_id`` is validated through ``ProjectRepository.get_or_raise`` for the
shared 404 envelope and is forwarded only to derivations with a project axis
(org/global domains are skipped, matching the other workspace directories).
``window`` bounds the trailing UTC history considered.

Mirrors ``frontend/src/types/workspaceYearDayParts.ts`` contracts.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_day_parts import WorkspaceDayPart
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_day_parts import (
    WorkspaceYearDayPartCount,
    WorkspaceYearDayPartEntry,
    WorkspaceYearDayParts,
)
from ..schemas.workspace_years import WorkspaceYear
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_YEARS = tuple(get_args(WorkspaceYear))  # y0 first
_PARTS = tuple(get_args(WorkspaceDayPart))  # night first
_CELLS = tuple((year, part) for year in _YEARS for part in _PARTS)
_CELL_INDEX = {cell: index for index, cell in enumerate(_CELLS)}

# Canonical record timestamp of each domain's feed item. These are the same
# fields the per-domain feeds already project onto the wire, so a heatmap cell
# always corresponds to a record that appears in that feed.
_RECORD_TIME_FIELDS: dict[str, str] = {
    "activity": "timestamp",
    "asset": "created_at",
    "collaboration": "occurred_at",
    "comment": "created_at",
    "conversation": "created_at",
    "event": "timestamp",
    "extension": "installed_at",
    "job": "created_at",
    "lineage": "created_at",
    "membership": "joined_at",
    "message": "created_at",
    "orchestration": "created_at",
    "organization": "created_at",
    "pipeline": "created_at",
    "project": "created_at",
    "publish": "published_at",
    "retry": "retried_at",
    "search": "updated_at",
    "tag": "newest_asset_at",
    "timeline": "occurred_at",
    "upload": "created_at",
    "user": "created_at",
    "version": "created_at",
}

# Most feed snapshots call their rows ``items``; the activity feed uses
# ``events``. Both carry one authoritative record timestamp per row.
_ITEM_LIST_FIELDS: dict[str, str] = {
    "activity": "events",
}

# Feed derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the other directories.
_PROJECT_SCOPED = frozenset(
    {
        "activity",
        "asset",
        "collaboration",
        "comment",
        "conversation",
        "event",
        "job",
        "lineage",
        "message",
        "orchestration",
        "pipeline",
        "publish",
        "retry",
        "search",
        "tag",
        "timeline",
        "upload",
        "version",
    }
)
# The repo feeds are unbounded at the repository layer; an effectively unlimited
# limit makes sure every record is read before the directory applies its window.
_ALL_ITEMS = 10**9


def _as_utc(value: object) -> datetime | None:
    """Normalize a feed timestamp (datetime or ISO string) to an aware UTC value."""
    stamp: datetime | None = None
    if isinstance(value, datetime):
        stamp = value
    elif isinstance(value, str):
        try:
            stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:  # pragma: no cover - feeds emit ISO timestamps
            return None
    if stamp is None:
        return None
    if stamp.tzinfo is None:
        return stamp.replace(tzinfo=UTC)
    return stamp.astimezone(UTC)


def _cell_count(year: str, part: str, count: int) -> WorkspaceYearDayPartCount:
    return WorkspaceYearDayPartCount(  # type: ignore[arg-type]
        year=year, part=part, count=count
    )


def _cell_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceYearDayPartCount], WorkspaceYearDayPartCount | None]:
    """Project cell buckets into contracts and derive the peak (lowest-cell tie)."""
    entries = [
        _cell_count(year, part, buckets[index])
        for index, (year, part) in enumerate(_CELLS)
    ]
    peak: WorkspaceYearDayPartCount | None = None
    if sum(buckets) > 0:
        index = max(range(len(_CELLS)), key=lambda i: (buckets[i], -i))
        year, part = _CELLS[index]
        peak = _cell_count(year, part, buckets[index])
    return entries, peak


class WorkspaceYearDayPartsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        feeds: dict[str, object],
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.feeds = feeds

    def year_day_parts(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceYearDayParts:
        """Build a fresh zero-filled directory of per-domain year/day-part heatmaps."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace year/day-part domain: {domain}")
        if window < 1:
            raise ValueError("window must be at least 1")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        anchor = self.clock().date()
        start = anchor - timedelta(days=window - 1)
        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        # name -> (cell buckets, distinct active cells, total records)
        derived: dict[str, tuple[list[int], int, int]] = {}
        for name in selected:
            feed_repo = self.feeds[name]
            snapshot = (
                feed_repo.feed(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_ITEMS
                )
                if project_id is not None
                else feed_repo.feed(limit=_ALL_ITEMS)  # type: ignore[attr-defined]
            )
            buckets = [0] * len(_CELLS)
            active_cells: set[tuple[str, str]] = set()
            field = _RECORD_TIME_FIELDS[name]
            rows = getattr(snapshot, _ITEM_LIST_FIELDS.get(name, "items"), [])
            for item in rows:
                stamp = _as_utc(getattr(item, field, None))
                if stamp is None or not start <= stamp.date() <= anchor:
                    continue
                year_index = anchor.year - stamp.year
                if not 0 <= year_index < len(_YEARS):  # pragma: no cover - window caps this
                    continue
                cell = (_YEARS[year_index], _PARTS[stamp.hour // 6])
                buckets[_CELL_INDEX[cell]] += 1
                active_cells.add(cell)
            derived[name] = (buckets, len(active_cells), sum(buckets))

        entries: list[WorkspaceYearDayPartEntry] = []
        for name in _DOMAINS:
            buckets, active_cell_count, _ = derived.get(
                name, ([0] * len(_CELLS), 0, 0)
            )
            by_year_day_part, peak = _cell_profile(buckets)
            entries.append(
                WorkspaceYearDayPartEntry(
                    domain=name,
                    by_year_day_part=by_year_day_part,
                    peak_year_day_part=peak,
                    active_cells=active_cell_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[index] for buckets, _, _ in derived.values())
            for index in range(len(_CELLS))
        ]
        _, busiest = _cell_profile(scope_buckets)
        return WorkspaceYearDayParts(
            year_day_parts=entries,
            total_records=sum(scope_buckets),
            busiest_year_day_part=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceYearDayPartsRepository"]
