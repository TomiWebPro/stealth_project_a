"""Authoritative asset calendar repository.

The calendar buckets the same asset projection as ``AssetFeedRepository.feed`` by
UTC calendar day, so the feed, the inventory stats and this daily view can never
drift: there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-type breakdown over the canonical asset
type order, giving a stable wire shape across the in-memory and SQLite adapters.
Only days with assets are emitted (a client maps them onto a calendar grid where
absent days have zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_assets`` and ``by_type``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id`` raises ``NotFoundError`` via the feed for the shared 404 envelope;
bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/assetCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.asset import AssetType
from ..schemas.asset_calendar import AssetCalendar, AssetCalendarDay
from ..schemas.asset_stats import AssetTypeCount
from ..schemas.common import utcnow
from .asset_feed import AssetFeedRepository
from .base import BaseRepository

_TYPES = tuple(get_args(AssetType))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived asset.
_ALL_ASSETS = 10**9


class AssetCalendarRepository(BaseRepository):
    def __init__(self, feed: AssetFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        type: AssetType | None = None,
        limit: int = 30,
    ) -> AssetCalendar:
        """Build a fresh newest-first page of daily asset buckets."""
        # feed() validates/404s an unknown project and derives every live asset
        # from the authoritative store; reuse it so the calendar cannot drift
        # from the feed or the inventory stats.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_ASSETS)
        items = feed.items
        if type is not None:
            items = [item for item in items if item.type == type]

        overall_types: Counter[str] = Counter(item.type for item in items)
        by_type = [
            AssetTypeCount(type=asset_type, count=overall_types.get(asset_type, 0))
            for asset_type in _TYPES
        ]

        # Group assets by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.type)

        days: list[AssetCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_types = Counter(grouped[day])
            days.append(
                AssetCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_type=[
                        AssetTypeCount(type=asset_type, count=day_types.get(asset_type, 0))
                        for asset_type in _TYPES
                    ],
                )
            )

        newest_asset = max(
            items,
            key=lambda item: (item.created_at, item.asset_id),
            default=None,
        )

        return AssetCalendar(
            days=days[:limit],
            total=len(days),
            total_assets=len(items),
            by_type=by_type,
            newest_asset_at=newest_asset.created_at if newest_asset is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["AssetCalendarRepository"]
