"""Authoritative workspace activity half-year/weekday directory repository.

The directory aggregates the canonical per-domain ``feed`` derivations so it
cannot drift: every record timestamp is read verbatim from a domain's own
``/{domain}/feed`` items (which ultimately come from that domain's authoritative
store), so removing the router leaves no second index behind. All reads are
fresh on every call. The feed field map, item-list map, project-scope set and
timestamp normalizer are imported from the canonical quarter/weekday directory
repository so all time-axis cross-tabs share one derivation.

Each feed item contributes one record to the UTC (half-year, weekday) cell of
its canonical record timestamp. Halves are the canonical h1-first
``WorkspaceHalfYear`` vocabulary (h1 = Jan-Jun, h2 = Jul-Dec) and weekdays the
Monday-first ``WorkspaceWeekday`` vocabulary (``stamp.weekday()``), both shared
with their profile directories. ``peak_half_weekday`` is the cell with the
highest count (ties broken by the lowest cell, h1 first then Monday first,
``None`` when the domain has no activity), ``active_cells`` is the distinct
populated cell count, and the whole-scope ``total_records``/
``busiest_half_weekday`` describe the whole filtered scope and are never
bounded by the domain filter. Every canonical domain is emitted in declaration
order with 14 zero-filled cells. An optional ``domain`` narrows to one domain;
an optional ``project_id`` is validated through ``ProjectRepository.get_or_raise``
for the shared 404 envelope and is forwarded only to derivations with a project
axis (org/global domains are skipped, matching the other workspace directories).
``window`` bounds the trailing UTC history considered.

Mirrors ``frontend/src/types/workspaceHalfYearWeekdays.ts`` contracts.
"""

from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_half_year_weekdays import (
    WorkspaceHalfYearWeekdayCount,
    WorkspaceHalfYearWeekdayEntry,
    WorkspaceHalfYearWeekdays,
)
from ..schemas.workspace_half_years import WorkspaceHalfYear
from ..schemas.workspace_weekdays import WorkspaceWeekday
from ..storage.base import DocumentStore
from .base import BaseRepository
from .workspace_quarter_weekdays import (
    _ITEM_LIST_FIELDS,
    _PROJECT_SCOPED,
    _RECORD_TIME_FIELDS,
    _as_utc,
)

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_HALVES = tuple(get_args(WorkspaceHalfYear))  # h1 first
_WEEKDAYS = tuple(get_args(WorkspaceWeekday))  # Monday first
_CELLS = tuple((half, weekday) for half in _HALVES for weekday in _WEEKDAYS)
_CELL_INDEX = {cell: index for index, cell in enumerate(_CELLS)}

# Whole-month halves: Jan-Jun -> h1, Jul-Dec -> h2 (matching /workspace/half-years).
_MONTH_HALF: dict[int, str] = {
    **{month: "h1" for month in range(1, 7)},
    **{month: "h2" for month in range(7, 13)},
}

# The repo feeds are unbounded at the repository layer; an effectively unlimited
# limit makes sure every record is read before the directory applies its window.
_ALL_ITEMS = 10**9


def _cell_count(half: str, weekday: str, count: int) -> WorkspaceHalfYearWeekdayCount:
    return WorkspaceHalfYearWeekdayCount(  # type: ignore[arg-type]
        half=half, weekday=weekday, count=count
    )


def _cell_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceHalfYearWeekdayCount], WorkspaceHalfYearWeekdayCount | None]:
    """Project cell buckets into contracts and derive the peak (lowest-cell tie)."""
    entries = [
        _cell_count(half, weekday, buckets[index])
        for index, (half, weekday) in enumerate(_CELLS)
    ]
    peak: WorkspaceHalfYearWeekdayCount | None = None
    if sum(buckets) > 0:
        index = max(range(len(_CELLS)), key=lambda i: (buckets[i], -i))
        half, weekday = _CELLS[index]
        peak = _cell_count(half, weekday, buckets[index])
    return entries, peak


class WorkspaceHalfYearWeekdaysRepository(BaseRepository):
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

    def half_year_weekdays(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceHalfYearWeekdays:
        """Build a fresh zero-filled directory of per-domain half-year/weekday cells."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace half-year/weekday domain: {domain}")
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
                half = _MONTH_HALF[stamp.month]
                weekday = _WEEKDAYS[stamp.weekday()]
                buckets[_CELL_INDEX[(half, weekday)]] += 1
                active_cells.add((half, weekday))
            derived[name] = (buckets, len(active_cells), sum(buckets))

        entries: list[WorkspaceHalfYearWeekdayEntry] = []
        for name in _DOMAINS:
            buckets, active_cell_count, _ = derived.get(
                name, ([0] * len(_CELLS), 0, 0)
            )
            by_half_weekday, peak = _cell_profile(buckets)
            entries.append(
                WorkspaceHalfYearWeekdayEntry(
                    domain=name,
                    by_half_weekday=by_half_weekday,
                    peak_half_weekday=peak,
                    active_cells=active_cell_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[index] for buckets, _, _ in derived.values())
            for index in range(len(_CELLS))
        ]
        _, busiest = _cell_profile(scope_buckets)
        return WorkspaceHalfYearWeekdays(
            half_year_weekdays=entries,
            total_records=sum(scope_buckets),
            busiest_half_weekday=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceHalfYearWeekdaysRepository"]
