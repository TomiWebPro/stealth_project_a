"""Authoritative workspace activity season/day-part directory repository.

The directory aggregates the canonical per-domain ``feed`` derivations so it
cannot drift: every record timestamp is read verbatim from a domain's own
``/{domain}/feed`` items (which ultimately come from that domain's authoritative
store), so removing the router leaves no second index behind. All reads are
fresh on every call.

Each feed item contributes one record to the UTC (meteorological season,
day-part) cell of its canonical record timestamp. Seasons use whole-month
boundaries — spring (March-May), summer (June-August), autumn (September-November)
and winter (December-February) — deliberately distinct from calendar quarters,
matching the season profile directory. Parts are the same 6-hour UTC bands as
the day-part profile directory. ``peak_season_day_part`` is the cell with the
highest count (ties broken by spring-first then night-first / lowest cell,
``None`` when the domain has no activity), ``active_cells`` is the distinct
populated cell count, and the whole-scope ``total_records``/
``busiest_season_day_part`` describe the whole filtered scope and are never
bounded by the domain filter. Every canonical domain is emitted in declaration
order with 16 zero-filled cells. An optional ``domain`` narrows to one domain;
an optional ``project_id`` is validated through ``ProjectRepository.get_or_raise``
for the shared 404 envelope and is forwarded only to derivations with a project
axis (org/global domains are skipped, matching the other workspace directories).
``window`` bounds the trailing UTC history considered.

Mirrors ``frontend/src/types/workspaceSeasonDayParts.ts`` contracts.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_day_parts import WorkspaceDayPart
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_season_day_parts import (
    WorkspaceSeasonDayPartCount,
    WorkspaceSeasonDayPartEntry,
    WorkspaceSeasonDayParts,
)
from ..schemas.workspace_seasons import WorkspaceSeason
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_SEASONS = tuple(get_args(WorkspaceSeason))  # spring first
_PARTS = tuple(get_args(WorkspaceDayPart))  # night first
_CELLS = tuple((season, part) for season in _SEASONS for part in _PARTS)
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


def _season_index(month: int) -> int:
    """Map a 1..12 month to its meteorological season bucket index.

    spring (3-5) -> 0, summer (6-8) -> 1, autumn (9-11) -> 2,
    winter (12, 1, 2) -> 3 — identical to the season profile directory.
    """
    return ((month - 3) % 12) // 3


def _cell_count(season: str, part: str, count: int) -> WorkspaceSeasonDayPartCount:
    return WorkspaceSeasonDayPartCount(  # type: ignore[arg-type]
        season=season, part=part, count=count
    )


def _cell_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceSeasonDayPartCount], WorkspaceSeasonDayPartCount | None]:
    """Project cell buckets into contracts and derive the peak (lowest-cell tie)."""
    entries = [
        _cell_count(season, part, buckets[index])
        for index, (season, part) in enumerate(_CELLS)
    ]
    peak: WorkspaceSeasonDayPartCount | None = None
    if sum(buckets) > 0:
        index = max(range(len(_CELLS)), key=lambda i: (buckets[i], -i))
        season, part = _CELLS[index]
        peak = _cell_count(season, part, buckets[index])
    return entries, peak


class WorkspaceSeasonDayPartsRepository(BaseRepository):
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

    def season_day_parts(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceSeasonDayParts:
        """Build a fresh zero-filled directory of per-domain season/day-part heatmaps."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace season/day-part domain: {domain}")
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
                cell = (_SEASONS[_season_index(stamp.month)], _PARTS[stamp.hour // 6])
                buckets[_CELL_INDEX[cell]] += 1
                active_cells.add(cell)
            derived[name] = (buckets, len(active_cells), sum(buckets))

        entries: list[WorkspaceSeasonDayPartEntry] = []
        for name in _DOMAINS:
            buckets, active_cell_count, _ = derived.get(
                name, ([0] * len(_CELLS), 0, 0)
            )
            by_season_day_part, peak = _cell_profile(buckets)
            entries.append(
                WorkspaceSeasonDayPartEntry(
                    domain=name,
                    by_season_day_part=by_season_day_part,
                    peak_season_day_part=peak,
                    active_cells=active_cell_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[index] for buckets, _, _ in derived.values())
            for index in range(len(_CELLS))
        ]
        _, busiest = _cell_profile(scope_buckets)
        return WorkspaceSeasonDayParts(
            season_day_parts=entries,
            total_records=sum(scope_buckets),
            busiest_season_day_part=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceSeasonDayPartsRepository"]
