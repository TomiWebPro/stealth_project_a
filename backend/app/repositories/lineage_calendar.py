"""Authoritative asset lineage calendar repository.

The calendar buckets the same typed-relationship projection as
``LineageFeedRepository.feed`` by the UTC calendar day of each link's
``created_at``, so the feed, the stats snapshot and this daily view cannot drift:
there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-type breakdown over the canonical
``RelationshipType`` order (reusing the ``LineageTypeCount`` contract from
``/lineage/stats``), giving a stable wire shape across the in-memory and SQLite
adapters. Only days with relationships are emitted (a client maps them onto a
calendar grid where absent days have zero activity), ordered newest-first by ISO
date for deterministic cross-backend paging. ``total``/``total_relationships``
and ``by_type`` describe the whole filtered scope before the ``limit`` page. An
unknown ``project_id`` raises ``NotFoundError`` via the feed for the shared 404
envelope; bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/lineageCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.asset import RelationshipType
from ..schemas.common import utcnow
from ..schemas.lineage_calendar import LineageCalendar, LineageCalendarDay
from ..schemas.lineage_stats import LineageTypeCount
from .base import BaseRepository
from .lineage_feed import LineageFeedRepository

_TYPES = tuple(get_args(RelationshipType))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived link.
_ALL_LINKS = 10**9


class LineageCalendarRepository(BaseRepository):
    def __init__(self, feed: LineageFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> LineageCalendar:
        """Build a fresh newest-first page of daily relationship buckets."""
        # feed() validates/404s an unknown project and derives every typed link
        # from the authoritative relationship store; reuse it so the calendar
        # cannot drift from the feed or the stats snapshot.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_LINKS)
        items = feed.items

        overall_types: Counter[str] = Counter(item.type for item in items)
        by_type = [
            LineageTypeCount(type=type_value, count=overall_types.get(type_value, 0))
            for type_value in _TYPES
        ]

        # Group relationships by the UTC calendar day of their creation time
        # (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.type)

        days: list[LineageCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_types = Counter(grouped[day])
            days.append(
                LineageCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_type=[
                        LineageTypeCount(type=type_value, count=day_types.get(type_value, 0))
                        for type_value in _TYPES
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.created_at, str(item.id)),
            default=None,
        )

        return LineageCalendar(
            days=days[:limit],
            total=len(days),
            total_relationships=feed.total,
            by_type=by_type,
            newest_relationship_at=newest.created_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["LineageCalendarRepository"]
