"""Authoritative workspace activity weekday-profile directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each domain's active-day record counts are read verbatim from its
own ``/{domain}/calendar`` buckets (which ultimately come from that domain's
authoritative store), so removing the router leaves no second index behind. All
reads are fresh on every call.

Each active calendar day (a day with a positive record count) contributes its
count to the matching Monday-first weekday bucket. ``peak_weekday`` is the
weekday with the highest count (ties broken by canonical order, ``None`` when the
domain has no activity), ``active_days`` is the distinct active-day count, and
the whole-scope ``total_records``/``busiest_weekday`` describe the whole filtered
scope and are never bounded by the domain filter — all bounded by a trailing
``window`` (1..365, validated at the router). Every canonical domain is emitted
in declaration order with seven zero-filled weekday buckets. An optional
``domain`` narrows to one domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to derivations with a project axis (org/global domains are skipped, matching
the other workspace directories).

Mirrors ``frontend/src/types/workspaceWeekdays.ts`` contracts.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_weekdays import (
    WorkspaceWeekday,
    WorkspaceWeekdayCount,
    WorkspaceWeekdayEntry,
    WorkspaceWeekdays,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_WEEKDAYS = tuple(get_args(WorkspaceWeekday))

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


def _weekday_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceWeekdayCount], WorkspaceWeekday | None]:
    """Project weekday buckets into contracts and derive the peak weekday."""
    entries = [
        WorkspaceWeekdayCount(weekday=weekday, count=count)
        for weekday, count in zip(_WEEKDAYS, buckets)
    ]
    peak: WorkspaceWeekday | None = None
    if sum(buckets) > 0:
        peak = _WEEKDAYS[max(range(len(_WEEKDAYS)), key=lambda i: (buckets[i], -i))]
    return entries, peak


class WorkspaceWeekdaysRepository(BaseRepository):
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

    def weekdays(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 90,
    ) -> WorkspaceWeekdays:
        """Build a fresh zero-filled directory of per-domain weekday profiles."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace weekday domain: {domain}")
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

        # name -> (weekday buckets, distinct active days, total records)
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
            buckets = [0] * len(_WEEKDAYS)
            active_dates: set[date] = set()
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
                buckets[active_date.weekday()] += count
                active_dates.add(active_date)
            derived[name] = (buckets, len(active_dates), sum(buckets))

        entries: list[WorkspaceWeekdayEntry] = []
        for name in _DOMAINS:
            buckets, active_days, _ = derived.get(name, ([0] * len(_WEEKDAYS), 0, 0))
            by_weekday, peak = _weekday_profile(buckets)
            entries.append(
                WorkspaceWeekdayEntry(
                    domain=name,
                    by_weekday=by_weekday,
                    peak_weekday=peak,
                    active_days=active_days,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [sum(buckets[i] for buckets, _, _ in derived.values()) for i in range(len(_WEEKDAYS))]
        _, busiest = _weekday_profile(scope_buckets)
        return WorkspaceWeekdays(
            weekdays=entries,
            total_records=sum(scope_buckets),
            busiest_weekday=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceWeekdaysRepository"]
