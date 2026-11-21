"""Authoritative job calendar repository.

The calendar buckets the same job projection as ``JobFeedRepository.feed`` by UTC
calendar day, so the feed, the stats snapshot and this daily view can never
drift: there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-status breakdown over the canonical
job lifecycle order, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with jobs are emitted (a client maps them onto a calendar
grid where absent days have zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_jobs`` and ``by_status``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id`` raises ``NotFoundError`` via the feed for the shared 404 envelope;
bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/jobCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.job_calendar import JobCalendar, JobCalendarDay
from ..schemas.job_stats import JobStatusCount
from ..schemas.operation import JobStatus
from .base import BaseRepository
from .job_feed import JobFeedRepository

_STATUSES = tuple(get_args(JobStatus))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived job.
_ALL_JOBS = 10**9


class JobCalendarRepository(BaseRepository):
    def __init__(self, feed: JobFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        status: JobStatus | None = None,
        limit: int = 30,
    ) -> JobCalendar:
        """Build a fresh newest-first page of daily job buckets."""
        # feed() validates/404s an unknown project and derives every job from the
        # authoritative store; reuse it so the calendar cannot drift from the
        # feed or the stats snapshot.
        feed = self.feed.feed(project_id=project_id, status=status, limit=_ALL_JOBS)
        items = feed.items

        overall_statuses: Counter[str] = Counter(item.status for item in items)
        by_status = [
            JobStatusCount(status=status_value, count=overall_statuses.get(status_value, 0))
            for status_value in _STATUSES
        ]

        # Group jobs by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.status)

        days: list[JobCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_statuses = Counter(grouped[day])
            days.append(
                JobCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_status=[
                        JobStatusCount(status=status_value, count=day_statuses.get(status_value, 0))
                        for status_value in _STATUSES
                    ],
                )
            )

        newest_job = max(
            items,
            key=lambda item: (item.created_at, item.job_id),
            default=None,
        )

        return JobCalendar(
            days=days[:limit],
            total=len(days),
            total_jobs=feed.total,
            by_status=by_status,
            newest_job_at=newest_job.created_at if newest_job is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["JobCalendarRepository"]
