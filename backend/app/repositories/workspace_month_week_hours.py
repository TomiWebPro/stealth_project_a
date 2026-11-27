"""Authoritative workspace activity week-of-month/hour heatmap directory repository.

The directory aggregates the canonical per-domain ``feed`` derivations so it
cannot drift: every record timestamp is read verbatim from a domain's own
``/{domain}/feed`` items (which ultimately come from that domain's authoritative
store), so removing the router leaves no second index behind. All reads are
fresh on every call.

Each feed item contributes one record to the UTC (week-of-month, hour) cell of
its canonical record timestamp. Weeks are the 1..5 week-of-month buckets
(``wk1``..``wk5``) shared with the week-of-month profile directory: days 1-7,
8-14, 15-21, 22-28 and 29-31 respectively (``wk5`` is empty in short/non-leap
Februaries), and are distinct from ISO weeks. Hours are plain 0..23 UTC bands.
``peak_month_week_hour`` is the cell with the highest count (ties broken by
``wk1``-first then lowest hour, ``None`` when the domain has no activity),
``active_cells`` is the distinct populated cell count, and the whole-scope
``total_records``/``busiest_month_week_hour`` describe the whole filtered scope
and are never bounded by the domain filter. Every canonical domain is emitted in
declaration order with 120 zero-filled cells. An optional ``domain`` narrows to
one domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to derivations with a project axis (org/global domains are skipped, matching
the other workspace directories). ``window`` bounds the trailing UTC history
considered.

Mirrors ``frontend/src/types/workspaceMonthWeekHours.ts`` contracts.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_week_hours import (
    WorkspaceMonthWeekHourCount,
    WorkspaceMonthWeekHourEntry,
    WorkspaceMonthWeekHours,
)
from ..schemas.workspace_month_weeks import WorkspaceMonthWeek
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_WEEKS = tuple(get_args(WorkspaceMonthWeek))  # wk1 first
_HOURS = tuple(range(24))
_CELLS = tuple((week, hour) for week in _WEEKS for hour in _HOURS)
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


def _cell_count(week: str, hour: int, count: int) -> WorkspaceMonthWeekHourCount:
    return WorkspaceMonthWeekHourCount(week=week, hour=hour, count=count)  # type: ignore[arg-type]


def _cell_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceMonthWeekHourCount], WorkspaceMonthWeekHourCount | None]:
    """Project cell buckets into contracts and derive the peak (lowest-cell tie)."""
    entries = [
        _cell_count(week, hour, buckets[index])
        for index, (week, hour) in enumerate(_CELLS)
    ]
    peak: WorkspaceMonthWeekHourCount | None = None
    if sum(buckets) > 0:
        index = max(range(len(_CELLS)), key=lambda i: (buckets[i], -i))
        week, hour = _CELLS[index]
        peak = _cell_count(week, hour, buckets[index])
    return entries, peak


class WorkspaceMonthWeekHoursRepository(BaseRepository):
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

    def month_week_hours(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceMonthWeekHours:
        """Build a fresh zero-filled directory of per-domain week-of-month/hour heatmaps."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace week-of-month/hour domain: {domain}")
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
            active_cells: set[tuple[str, int]] = set()
            field = _RECORD_TIME_FIELDS[name]
            rows = getattr(snapshot, _ITEM_LIST_FIELDS.get(name, "items"), [])
            for item in rows:
                stamp = _as_utc(getattr(item, field, None))
                if stamp is None or not start <= stamp.date() <= anchor:
                    continue
                cell = (_WEEKS[(stamp.day - 1) // 7], stamp.hour)
                buckets[_CELL_INDEX[cell]] += 1
                active_cells.add(cell)
            derived[name] = (buckets, len(active_cells), sum(buckets))

        entries: list[WorkspaceMonthWeekHourEntry] = []
        for name in _DOMAINS:
            buckets, active_cell_count, _ = derived.get(
                name, ([0] * len(_CELLS), 0, 0)
            )
            by_month_week_hour, peak = _cell_profile(buckets)
            entries.append(
                WorkspaceMonthWeekHourEntry(
                    domain=name,
                    by_month_week_hour=by_month_week_hour,
                    peak_month_week_hour=peak,
                    active_cells=active_cell_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[index] for buckets, _, _ in derived.values())
            for index in range(len(_CELLS))
        ]
        _, busiest = _cell_profile(scope_buckets)
        return WorkspaceMonthWeekHours(
            month_week_hours=entries,
            total_records=sum(scope_buckets),
            busiest_month_week_hour=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceMonthWeekHoursRepository"]
