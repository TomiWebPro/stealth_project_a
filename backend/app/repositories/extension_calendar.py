"""Authoritative extension-installation calendar repository.

The calendar buckets the same installation projection as
``ExtensionFeedRepository.feed`` by the UTC calendar day of each extension's
``installed_at``, so the feed, the stats snapshot and this daily view cannot
drift: there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-type breakdown over the canonical
``ExtensionType`` order (reusing the ``ExtensionTypeCount`` contract from
``/extensions/stats``), giving a stable wire shape across the in-memory and
SQLite adapters. Only days with installations are emitted (a client maps them
onto a calendar grid where absent days have zero activity), ordered newest-first
by ISO date for deterministic cross-backend paging. ``total``/
``total_extensions`` and ``by_type`` describe the whole filtered scope before the
``limit`` page. Optional ``type``/``status`` scopes narrow the same derivation;
bound/filter validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/extensionCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args

from ..schemas.common import utcnow
from ..schemas.extension_calendar import ExtensionCalendar, ExtensionCalendarDay
from ..schemas.extension_stats import ExtensionTypeCount
from ..schemas.provider import ExtensionStatus, ExtensionType
from .base import BaseRepository
from .extension_feed import ExtensionFeedRepository

_TYPES = tuple(get_args(ExtensionType))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived extension.
_ALL_EXTENSIONS = 10**9


class ExtensionCalendarRepository(BaseRepository):
    def __init__(self, feed: ExtensionFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        type: ExtensionType | None = None,
        status: ExtensionStatus | None = None,
        limit: int = 30,
    ) -> ExtensionCalendar:
        """Build a fresh newest-first page of daily installation buckets."""
        # feed() derives every installed extension from the authoritative
        # EXTENSIONS collection, so reusing it keeps the calendar in agreement
        # with the feed and the stats snapshot.
        feed = self.feed.feed(type=type, status=status, limit=_ALL_EXTENSIONS)
        items = feed.items

        overall_types: Counter[str] = Counter(item.type for item in items)
        by_type = [
            ExtensionTypeCount(type=type_value, count=overall_types.get(type_value, 0))
            for type_value in _TYPES
        ]

        # Group installations by the UTC calendar day they were recorded (ISO
        # dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.installed_at.date().isoformat()
            grouped.setdefault(day, []).append(item.type)

        days: list[ExtensionCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_types = Counter(grouped[day])
            days.append(
                ExtensionCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_type=[
                        ExtensionTypeCount(type=type_value, count=day_types.get(type_value, 0))
                        for type_value in _TYPES
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.installed_at, str(item.extension_id)),
            default=None,
        )

        return ExtensionCalendar(
            days=days[:limit],
            total=len(days),
            total_extensions=feed.total,
            by_type=by_type,
            newest_extension_at=newest.installed_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["ExtensionCalendarRepository"]
