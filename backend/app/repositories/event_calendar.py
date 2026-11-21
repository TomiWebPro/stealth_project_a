"""Authoritative job event calendar repository.

The calendar buckets the same event projection as ``EventFeedRepository.feed`` by
the UTC calendar day of each event's timestamp, so the feed, the event stats and
this daily view can never drift: there is no second index to maintain and removing
the router leaves no collection behind. The feed joins events to their parent jobs
for project attribution (skipping orphans) and applies the project/type scopes, so
the calendar inherits identical filtering and 404 behaviour.

Each active day carries a zero-filled event-type breakdown over the canonical
``JobEventType`` order, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with events are emitted (a client maps them onto a calendar grid
where absent days have zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_events`` and ``by_type``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id`` raises ``NotFoundError`` via the feed for the shared 404 envelope;
bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/eventCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.event_calendar import EventCalendar, EventCalendarDay
from ..schemas.event_stats import EventTypeCount
from ..schemas.operation import JobEventType
from .base import BaseRepository
from .event_feed import EventFeedRepository

_TYPES = tuple(get_args(JobEventType))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived event.
_ALL_EVENTS = 10**9


class EventCalendarRepository(BaseRepository):
    def __init__(self, feed: EventFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        type: JobEventType | None = None,
        limit: int = 30,
    ) -> EventCalendar:
        """Build a fresh newest-first page of daily event buckets."""
        # feed() validates/404s unknown projects and derives every event from the
        # authoritative stores; reuse it so the calendar cannot drift from the
        # feed or the event stats.
        feed = self.feed.feed(
            project_id=project_id,
            type=type,
            limit=_ALL_EVENTS,
        )
        items = feed.items

        overall_types: Counter[str] = Counter(item.type for item in items)
        by_type = [
            EventTypeCount(type=bucket, count=overall_types.get(bucket, 0))
            for bucket in _TYPES
        ]

        # Group events by their UTC timestamp day (ISO dates sort chronologically).
        grouped: dict[str, list[JobEventType]] = {}
        for item in items:
            day = item.timestamp.date().isoformat()
            grouped.setdefault(day, []).append(item.type)

        days: list[EventCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_types = Counter(grouped[day])
            days.append(
                EventCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_type=[
                        EventTypeCount(type=bucket, count=day_types.get(bucket, 0))
                        for bucket in _TYPES
                    ],
                )
            )

        newest_event = max(
            items,
            key=lambda item: (item.timestamp, str(item.job_id), item.seq),
            default=None,
        )

        return EventCalendar(
            days=days[:limit],
            total=len(days),
            total_events=feed.total,
            by_type=by_type,
            newest_event_at=(
                newest_event.timestamp if newest_event is not None else None
            ),
            generated_at=self.clock(),
        )


__all__ = ["EventCalendarRepository"]
