"""Authoritative activity calendar repository.

The calendar buckets the same workspace derivation as the activity feed
(``ActivityRepository.feed``) by UTC calendar day, so the feed, the stats snapshot
and this daily view can never drift: there is no second index to maintain and
removing the router leaves no collection behind.

Each active day carries a zero-filled per-kind breakdown over the canonical
activity kinds, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with activity are emitted (a client maps them onto a calendar
grid where absent days are zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_events`` and ``by_kind``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id`` raises ``NotFoundError`` via the feed for the shared 404 envelope;
bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/activityCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.activity import ActivityKind
from ..schemas.activity_calendar import ActivityCalendar, ActivityCalendarDay
from ..schemas.activity_stats import ActivityKindCount
from ..schemas.common import utcnow
from .activity import ActivityRepository
from .base import BaseRepository

_KINDS = tuple(get_args(ActivityKind))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived event.
_ALL_EVENTS = 10**9


class ActivityCalendarRepository(BaseRepository):
    def __init__(self, activity: ActivityRepository, clock=utcnow) -> None:
        super().__init__(activity.store, clock)
        self.activity = activity

    def calendar(self, *, project_id: UUID | None = None, limit: int = 30) -> ActivityCalendar:
        """Build a fresh newest-first page of daily activity buckets."""
        # feed() validates/404s an unknown project and derives every event from
        # the authoritative stores; reuse it so the calendar cannot drift from
        # the feed or the stats snapshot.
        feed = self.activity.feed(project_id=project_id, limit=_ALL_EVENTS)
        events = feed.events

        overall_kinds: Counter[str] = Counter(event.kind for event in events)
        by_kind = [
            ActivityKindCount(kind=kind, count=overall_kinds.get(kind, 0))
            for kind in _KINDS
        ]

        # Group events by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for event in events:
            day = event.timestamp.date().isoformat()
            grouped.setdefault(day, []).append(event.kind)

        days: list[ActivityCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_kinds = Counter(grouped[day])
            days.append(
                ActivityCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_kind=[
                        ActivityKindCount(kind=kind, count=day_kinds.get(kind, 0))
                        for kind in _KINDS
                    ],
                )
            )

        newest_event = max(
            events,
            key=lambda event: (event.timestamp, event.id),
            default=None,
        )

        return ActivityCalendar(
            days=days[:limit],
            total=len(days),
            total_events=feed.total,
            by_kind=by_kind,
            newest_event_at=newest_event.timestamp if newest_event is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["ActivityCalendarRepository"]
