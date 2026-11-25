"""Authoritative workspace calendar repository.

The unified calendar aggregates the canonical per-domain calendar derivations
so it cannot drift: every day bucket comes from a domain's own
``GET /{domain}/calendar`` repository (and through it that domain's authoritative
feed/stats), so removing the router leaves no second index behind. All reads are
fresh on every call.

Only days that actually contain activity are emitted (a client maps them onto a
calendar grid where absent days are zero activity), ordered newest-first by ISO
date for deterministic cross-backend paging. ``total`` counts the distinct
active days and ``total_events`` the recorded events before the ``days`` page;
``by_domain`` is a zero-filled whole-scope breakdown. An optional ``domain``
narrows to one canonical domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to the project-scoped calendars (non-project domains are skipped, since
they have no project axis). Bounds are validated at the router (shared 422
envelope).

Mirrors ``frontend/src/types/workspaceCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_calendar import (
    WorkspaceCalendar,
    WorkspaceCalendarDay,
    WorkspaceCalendarDomain,
    WorkspaceCalendarDomainCount,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceCalendarDomain))
# The calendars that expose a project axis (their `calendar()` accepts project_id).
# extension/membership/organization/project/user calendars are org- or global-scoped
# and are skipped when a project scope is requested.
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
# The domain calendars slice their own pages; the repository has no cap, so an
# effectively unlimited limit yields every active day before the router's page.
_ALL_DAYS = 10**9


class WorkspaceCalendarRepository(BaseRepository):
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

    def calendar(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        days: int = 30,
    ) -> WorkspaceCalendar:
        """Build a fresh newest-first page of aggregated daily buckets."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown calendar.
            raise ValueError(f"Unknown workspace calendar domain: {domain}")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        # date -> domain -> count, summed from each canonical domain calendar.
        per_day: dict[str, Counter[str]] = {}
        domain_totals: Counter[str] = Counter()
        for name in selected:
            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(project_id=project_id, limit=_ALL_DAYS)
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)
            )
            for day in calendar.days:
                per_day.setdefault(day.date, Counter())[name] += day.count
                domain_totals[name] += day.count

        by_domain = [
            WorkspaceCalendarDomainCount(domain=name, count=domain_totals.get(name, 0))
            for name in _DOMAINS
        ]

        day_rows: list[WorkspaceCalendarDay] = []
        for date in sorted(per_day, reverse=True):
            counts = per_day[date]
            day_rows.append(
                WorkspaceCalendarDay(
                    date=date,
                    count=sum(counts.values()),
                    by_domain=[
                        WorkspaceCalendarDomainCount(
                            domain=name, count=counts.get(name, 0)
                        )
                        for name in _DOMAINS
                    ],
                )
            )

        return WorkspaceCalendar(
            days=day_rows[:days],
            total=len(day_rows),
            total_events=sum(domain_totals.values()),
            by_domain=by_domain,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceCalendarRepository"]
