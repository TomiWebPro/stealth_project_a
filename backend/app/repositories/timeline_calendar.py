"""Authoritative timeline activity calendar repository.

The calendar buckets the same cross-domain derivation as the unified timeline
feed (``TimelineRepository.timeline``) by UTC calendar day, so the feed, the
stats snapshot and this daily view can never drift: there is no second index to
maintain and removing the router leaves no collection behind.

Each active day carries a zero-filled per-kind breakdown over the canonical
timeline kinds, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with activity are emitted (a client maps them onto a calendar
grid where absent days are zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_entries`` and ``by_kind``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id`` raises ``NotFoundError`` via the feed for the shared 404 envelope;
bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/timelineCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.timeline import TimelineKind, TimelineKindCount
from ..schemas.timeline_calendar import TimelineCalendar, TimelineCalendarDay
from .base import BaseRepository
from .timeline import TimelineRepository

_KINDS = tuple(get_args(TimelineKind))
# The feed caps its page at the HTTP layer (Query le=100); the repository itself
# has no cap, so an effectively unlimited limit yields every derived entry.
_ALL_ENTRIES = 10**9


class TimelineCalendarRepository(BaseRepository):
    def __init__(self, timeline: TimelineRepository, clock=utcnow) -> None:
        super().__init__(timeline.store, clock)
        self.timeline = timeline

    def calendar(self, *, project_id: UUID | None = None, limit: int = 30) -> TimelineCalendar:
        """Build a fresh newest-first page of daily activity buckets."""
        # timeline() validates/404s an unknown project and derives every entry from
        # the authoritative stores; reuse it so the calendar cannot drift from the
        # feed or the stats snapshot.
        feed = self.timeline.timeline(project_id=project_id, limit=_ALL_ENTRIES)
        entries = feed.items

        overall_kinds: Counter[str] = Counter(entry.kind for entry in entries)
        by_kind = [
            TimelineKindCount(kind=kind, count=overall_kinds.get(kind, 0))
            for kind in _KINDS
        ]

        # Group entries by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for entry in entries:
            day = entry.occurred_at.date().isoformat()
            grouped.setdefault(day, []).append(entry.kind)

        days: list[TimelineCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_kinds = Counter(grouped[day])
            days.append(
                TimelineCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_kind=[
                        TimelineKindCount(kind=kind, count=day_kinds.get(kind, 0))
                        for kind in _KINDS
                    ],
                )
            )

        newest_entry = max(
            entries,
            key=lambda entry: (entry.occurred_at, str(entry.id)),
            default=None,
        )

        return TimelineCalendar(
            days=days[:limit],
            total=len(days),
            total_entries=feed.total,
            by_kind=by_kind,
            newest_entry_at=newest_entry.occurred_at if newest_entry is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["TimelineCalendarRepository"]
