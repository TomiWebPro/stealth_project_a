"""Authoritative workspace activity day-of-year profile directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each domain's active-day record counts are read verbatim from its
own ``/{domain}/calendar`` buckets (which ultimately come from that domain's
authoritative store), so removing the router leaves no second index behind. All
reads are fresh on every call.

Each active calendar day (a day with a positive record count) contributes its
count to the matching day-of-year bucket ``d001``..``d366`` (via ``tm_yday``,
so leap years are handled correctly and ``d366`` only fills on a leap day).
``peak_day`` is the day with the highest count (ties broken by canonical d001..
first order, ``None`` when the domain has no activity), ``active_days`` is the
distinct day-of-year count, and the whole-scope ``total_records``/``busiest_day``
describe the whole filtered scope and are never bounded by the domain filter.
Every canonical domain is emitted in declaration order with 366 zero-filled day
buckets. An optional ``domain`` narrows to one domain; an optional ``project_id``
is validated through ``ProjectRepository.get_or_raise`` for the shared 404
envelope and is forwarded only to derivations with a project axis (org/global
domains are skipped, matching the other workspace directories).

Mirrors ``frontend/src/types/workspaceYearDays.ts`` contracts.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_days import (
    WorkspaceYearDay,
    WorkspaceYearDayCount,
    WorkspaceYearDayEntry,
    WorkspaceYearDays,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_DAYS = tuple(get_args(WorkspaceYearDay))

# Calendar derivations that expose a `project_id` axis. The five remaining domains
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
# The calendars are derived on the fly and have no HTTP cap at the repository
# layer; an effectively unlimited limit makes sure every active day is read.
_ALL_DAYS = 10**9


def _day_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceYearDayCount], WorkspaceYearDay | None]:
    """Project day-of-year buckets into contracts and derive the peak day."""
    entries = [
        WorkspaceYearDayCount(day=day, count=count)
        for day, count in zip(_DAYS, buckets)
    ]
    peak: WorkspaceYearDay | None = None
    if sum(buckets) > 0:
        peak = _DAYS[max(range(len(_DAYS)), key=lambda i: (buckets[i], -i))]
    return entries, peak


class WorkspaceYearDaysRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        calendars: dict[str, object],
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.calendars = calendars

    def days(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceYearDays:
        """Build a fresh zero-filled directory of per-domain day-of-year profiles."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace year-day domain: {domain}")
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

        # name -> (day buckets, distinct active days, total records)
        derived: dict[str, tuple[list[int], int, int]] = {}
        for name in selected:
            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            buckets = [0] * len(_DAYS)
            active_days: set[int] = set()
            for day in calendar.days:  # type: ignore[attr-defined]
                count = int(day.count)
                if count <= 0:
                    continue
                try:
                    active_date = date.fromisoformat(day.date)
                except ValueError:  # pragma: no cover - calendars emit ISO dates
                    continue
                if not start <= active_date <= anchor:
                    continue
                day_of_year = active_date.timetuple().tm_yday
                buckets[day_of_year - 1] += count
                active_days.add(day_of_year)
            derived[name] = (buckets, len(active_days), sum(buckets))

        entries: list[WorkspaceYearDayEntry] = []
        for name in _DOMAINS:
            buckets, active_day_count, _ = derived.get(name, ([0] * len(_DAYS), 0, 0))
            by_day, peak = _day_profile(buckets)
            entries.append(
                WorkspaceYearDayEntry(
                    domain=name,
                    by_day=by_day,
                    peak_day=peak,
                    active_days=active_day_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[i] for buckets, _, _ in derived.values())
            for i in range(len(_DAYS))
        ]
        _, busiest = _day_profile(scope_buckets)
        return WorkspaceYearDays(
            days=entries,
            total_records=sum(scope_buckets),
            busiest_day=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceYearDaysRepository"]
