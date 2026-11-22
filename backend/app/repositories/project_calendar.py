"""Authoritative project calendar repository.

The calendar buckets the same project projection as ``ProjectFeedRepository.feed``
by UTC calendar day, so the feed, the stats snapshot and this daily view can
never drift: there is no second index to maintain and removing the router leaves
no collection behind.

Each active day carries a zero-filled per-lifecycle breakdown over the canonical
project lifecycle order, giving a stable wire shape across the in-memory and
SQLite adapters. Only days with projects are emitted (a client maps them onto a
calendar grid where absent days have zero activity), ordered newest-first by ISO
date for deterministic cross-backend paging. ``total``/``total_projects`` and
``by_lifecycle`` describe the whole filtered scope before the ``limit`` page.
An unknown-but-valid ``org_id`` yields a zero-filled calendar (matching the
project feed); malformed values are rejected at the router (shared 422 envelope).

Mirrors ``frontend/src/types/projectCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.project_calendar import ProjectCalendar, ProjectCalendarDay
from ..schemas.project_stats import ProjectLifecycle, ProjectLifecycleCount
from .base import BaseRepository
from .project_feed import ProjectFeedRepository

_LIFECYCLES = tuple(get_args(ProjectLifecycle))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived project.
_ALL_PROJECTS = 10**9


class ProjectCalendarRepository(BaseRepository):
    def __init__(self, feed: ProjectFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        org_id: UUID | None = None,
        lifecycle: ProjectLifecycle | None = None,
        limit: int = 30,
    ) -> ProjectCalendar:
        """Build a fresh newest-first page of daily project buckets."""
        # feed() derives every project from the authoritative store and applies
        # the same org/lifecycle scopes; reuse it so the calendar cannot drift
        # from the feed or the stats snapshot.
        feed = self.feed.feed(org_id=org_id, lifecycle=lifecycle, limit=_ALL_PROJECTS)
        items = feed.items

        overall_lifecycles: Counter[str] = Counter(item.lifecycle for item in items)
        by_lifecycle = [
            ProjectLifecycleCount(lifecycle=value, count=overall_lifecycles.get(value, 0))
            for value in _LIFECYCLES
        ]

        # Group projects by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.lifecycle)

        days: list[ProjectCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_lifecycles = Counter(grouped[day])
            days.append(
                ProjectCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_lifecycle=[
                        ProjectLifecycleCount(lifecycle=value, count=day_lifecycles.get(value, 0))
                        for value in _LIFECYCLES
                    ],
                )
            )

        # The feed orders items newest-first by (created_at, project_id), so the
        # first item is already the deterministic newest-project recency signal.
        newest_project = items[0] if items else None

        return ProjectCalendar(
            days=days[:limit],
            total=len(days),
            total_projects=feed.total,
            by_lifecycle=by_lifecycle,
            newest_project_at=newest_project.created_at if newest_project is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["ProjectCalendarRepository"]
