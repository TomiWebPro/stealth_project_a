"""Authoritative collaboration-calendar repository.

The calendar buckets the same presence/comment signal projection as
``CollaborationFeedRepository.feed`` by the UTC calendar day of each signal's
``occurred_at``, so the feed, the stats snapshot and this daily view cannot
drift: there is no second index to maintain and removing the router leaves no
collection behind. An unknown ``project_id`` raises ``NotFoundError`` via the
feed for the shared 404 envelope; bounds are validated at the router (shared 422
envelope).

Each active day carries a zero-filled per-kind breakdown over the canonical
``CollaborationSignal`` order (presence/comment), giving a stable wire shape
across the in-memory and SQLite adapters. Only days with signals are emitted
(a client maps them onto a calendar grid where absent days have zero activity),
ordered newest-first by ISO date for deterministic cross-backend paging.
``total``/``total_signals`` and ``by_kind`` describe the whole filtered scope
before the ``limit`` page.

Mirrors ``frontend/src/types/collaborationCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.collaboration_calendar import (
    CollaborationCalendar,
    CollaborationCalendarDay,
    CollaborationCalendarKindCount,
)
from ..schemas.collaboration_feed import CollaborationSignal
from ..schemas.common import utcnow
from .base import BaseRepository
from .collaboration_feed import CollaborationFeedRepository

_KINDS = tuple(get_args(CollaborationSignal))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived signal.
_ALL_SIGNALS = 10**9


class CollaborationCalendarRepository(BaseRepository):
    def __init__(self, feed: CollaborationFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        signal: CollaborationSignal | None = None,
        limit: int = 30,
    ) -> CollaborationCalendar:
        """Build a fresh newest-first page of daily collaboration-signal buckets."""
        # feed() validates/404s an unknown project and derives every signal from
        # the authoritative stores; reuse it so the calendar cannot drift from
        # the feed or the stats snapshot.
        feed = self.feed.feed(project_id=project_id, signal=signal, limit=_ALL_SIGNALS)
        items = feed.items

        overall_kinds: Counter[str] = Counter(item.signal for item in items)
        by_kind = [
            CollaborationCalendarKindCount(
                kind=kind_value, count=overall_kinds.get(kind_value, 0)
            )
            for kind_value in _KINDS
        ]

        # Group signals by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.occurred_at.date().isoformat()
            grouped.setdefault(day, []).append(item.signal)

        days: list[CollaborationCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_kinds = Counter(grouped[day])
            days.append(
                CollaborationCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_kind=[
                        CollaborationCalendarKindCount(
                            kind=kind_value, count=day_kinds.get(kind_value, 0)
                        )
                        for kind_value in _KINDS
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (
                item.occurred_at,
                str(item.signal_id),
                item.signal,
                str(item.project_id),
            ),
            default=None,
        )

        return CollaborationCalendar(
            days=days[:limit],
            total=len(days),
            total_signals=feed.total,
            by_kind=by_kind,
            newest_signal_at=newest.occurred_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["CollaborationCalendarRepository"]
