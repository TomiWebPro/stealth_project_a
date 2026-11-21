"""Authoritative upload-ticket calendar repository.

The calendar buckets the same ticket projection as ``UploadFeedRepository.feed`` by
UTC calendar day, so the feed, the stats snapshot and this daily view can never
drift: there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-status breakdown over the canonical
``UploadStatus`` order, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with tickets are emitted (a client maps them onto a calendar
grid where absent days have zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_uploads`` and ``by_status``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id`` raises ``NotFoundError`` via the feed for the shared 404 envelope;
bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/uploadCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.upload_calendar import UploadCalendar, UploadCalendarDay
from ..schemas.upload_stats import UploadStatus, UploadStatusCount
from .base import BaseRepository
from .upload_feed import UploadFeedRepository

_STATUSES = tuple(get_args(UploadStatus))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived ticket.
_ALL_TICKETS = 10**9


class UploadCalendarRepository(BaseRepository):
    def __init__(self, feed: UploadFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> UploadCalendar:
        """Build a fresh newest-first page of daily upload-ticket buckets."""
        # feed() validates/404s an unknown project and derives every ticket from the
        # authoritative store; reuse it so the calendar cannot drift from the feed.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_TICKETS)
        items = feed.items

        overall_statuses: Counter[str] = Counter(item.status for item in items)
        by_status = [
            UploadStatusCount(status=status_value, count=overall_statuses.get(status_value, 0))
            for status_value in _STATUSES
        ]

        # Group tickets by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.status)

        days: list[UploadCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_statuses = Counter(grouped[day])
            days.append(
                UploadCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_status=[
                        UploadStatusCount(status=status_value, count=day_statuses.get(status_value, 0))
                        for status_value in _STATUSES
                    ],
                )
            )

        newest_ticket = max(
            items,
            key=lambda item: (item.created_at, str(item.upload_id)),
            default=None,
        )

        return UploadCalendar(
            days=days[:limit],
            total=len(days),
            total_uploads=feed.total,
            by_status=by_status,
            newest_upload_at=newest_ticket.created_at if newest_ticket is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["UploadCalendarRepository"]
