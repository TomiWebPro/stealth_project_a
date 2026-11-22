"""Authoritative job retry calendar repository.

The calendar buckets the same retried-job projection as ``RetryFeedRepository.feed``
by the UTC calendar day of the job's ``retried_at`` recency signal, so the feed,
the stats snapshot and this daily view cannot drift: there is no second index to
maintain and removing the router leaves no collection behind.

Each active day carries a zero-filled per-status breakdown over the canonical
``JobStatus`` order (reusing the ``RetryStatusCount`` contract from
``/retries/stats``), giving a stable wire shape across the in-memory and SQLite
adapters. Only days with retried jobs are emitted (a client maps them onto a
calendar grid where absent days have zero activity), ordered newest-first by ISO
date for deterministic cross-backend paging. ``total``/``total_jobs``/
``total_retries`` and ``by_status`` describe the whole filtered scope before the
``limit`` page. An unknown ``project_id`` raises ``NotFoundError`` via the feed
for the shared 404 envelope; bounds are validated at the router (shared 422
envelope).

Mirrors ``frontend/src/types/retryCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.operation import JobStatus
from ..schemas.retry_calendar import RetryCalendar, RetryCalendarDay
from ..schemas.retry_stats import RetryStatusCount
from .base import BaseRepository
from .retry_feed import RetryFeedRepository

_STATUSES = tuple(get_args(JobStatus))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived retried job.
_ALL_RETRIES = 10**9


class RetryCalendarRepository(BaseRepository):
    def __init__(self, feed: RetryFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> RetryCalendar:
        """Build a fresh newest-first page of daily retried-job buckets."""
        # feed() validates/404s an unknown project and derives every retried job
        # from the authoritative ledger; reuse it so the calendar cannot drift
        # from the feed or the stats snapshot.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_RETRIES)
        items = feed.items

        overall_statuses: Counter[str] = Counter(item.status for item in items)
        by_status = [
            RetryStatusCount(status=status_value, jobs=overall_statuses.get(status_value, 0))
            for status_value in _STATUSES
        ]

        # Group retried jobs by the UTC calendar day of their recency signal
        # (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.retried_at.date().isoformat()
            grouped.setdefault(day, []).append(item.status)

        days: list[RetryCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_statuses = Counter(grouped[day])
            days.append(
                RetryCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_status=[
                        RetryStatusCount(status=status_value, jobs=day_statuses.get(status_value, 0))
                        for status_value in _STATUSES
                    ],
                )
            )

        newest_retry = max(
            items,
            key=lambda item: (item.retried_at, str(item.job_id)),
            default=None,
        )

        return RetryCalendar(
            days=days[:limit],
            total=len(days),
            total_jobs=feed.total,
            total_retries=sum(item.retries for item in items),
            by_status=by_status,
            newest_retry_at=newest_retry.retried_at if newest_retry is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["RetryCalendarRepository"]
