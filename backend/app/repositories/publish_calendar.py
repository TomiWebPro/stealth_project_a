"""Authoritative publish calendar repository.

The calendar buckets the same publish projection as ``PublishFeedRepository.feed``
by UTC calendar day (the receipt's ``published_at``), so the feed, the publish
stats and this daily view can never drift: there is no second index to maintain
and removing the router leaves no collection behind.

Each active day carries a zero-filled per-asset-type breakdown over the canonical
asset type order, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with publishes are emitted (a client maps them onto a
calendar grid where absent days have zero activity), ordered newest-first by ISO
date for deterministic cross-backend paging. ``total``/``total_published`` and
``by_type`` describe the whole filtered scope before the ``limit`` page. An
unknown ``project_id`` raises ``NotFoundError`` via the feed for the shared 404
envelope; bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/publishCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.asset import AssetType
from ..schemas.asset_stats import AssetTypeCount
from ..schemas.common import utcnow
from ..schemas.publish_calendar import PublishCalendar, PublishCalendarDay
from .base import BaseRepository
from .publish_feed import PublishFeedRepository

_TYPES = tuple(get_args(AssetType))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived publish.
_ALL_PUBLISHES = 10**9


class PublishCalendarRepository(BaseRepository):
    def __init__(self, feed: PublishFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> PublishCalendar:
        """Build a fresh newest-first page of daily publish buckets."""
        # feed() validates/404s an unknown project and derives every published
        # asset from the authoritative store; reuse it so the calendar cannot
        # drift from the feed or the publish stats.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_PUBLISHES)
        items = feed.items

        overall_types: Counter[str] = Counter(item.asset_type for item in items)
        by_type = [
            AssetTypeCount(type=asset_type, count=overall_types.get(asset_type, 0))
            for asset_type in _TYPES
        ]

        # Group publishes by their receipt's UTC calendar day (ISO dates sort
        # chronologically), not by asset creation, so a publish lands on the day
        # it was actually delivered.
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.published_at.date().isoformat()
            grouped.setdefault(day, []).append(item.asset_type)

        days: list[PublishCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_types = Counter(grouped[day])
            days.append(
                PublishCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_type=[
                        AssetTypeCount(type=asset_type, count=day_types.get(asset_type, 0))
                        for asset_type in _TYPES
                    ],
                )
            )

        newest_publish = max(items, key=lambda item: (item.published_at, str(item.asset_id)), default=None)

        return PublishCalendar(
            days=days[:limit],
            total=len(days),
            total_published=len(items),
            by_type=by_type,
            newest_published_at=newest_publish.published_at if newest_publish is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["PublishCalendarRepository"]
