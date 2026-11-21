"""Authoritative version calendar repository.

The calendar buckets the same version projection as
``VersionFeedRepository.feed`` by UTC calendar day, so the feed, the version
stats and this daily view can never drift: there is no second index to maintain
and removing the router leaves no collection behind.

Each active day carries a per-version-number breakdown ordered ascending by
version number (matching ``/versions/stats``), giving a stable wire shape across
the in-memory and SQLite adapters. Only days with version records are emitted (a
client maps them onto a calendar grid where absent days have zero activity),
ordered newest-first by ISO date for deterministic cross-backend paging.
``total``/``total_versions`` and ``by_version`` describe the whole filtered scope
before the ``limit`` page. An unknown ``project_id`` raises ``NotFoundError`` via
the feed for the shared 404 envelope; bounds are validated at the router (shared
422 envelope).

Mirrors ``frontend/src/types/versionCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.version_calendar import VersionCalendar, VersionCalendarDay
from ..schemas.version_stats import VersionNumberCount
from .base import BaseRepository
from .version_feed import VersionFeedRepository

# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived version.
_ALL_VERSIONS = 10**9


class VersionCalendarRepository(BaseRepository):
    def __init__(self, feed: VersionFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> VersionCalendar:
        """Build a fresh newest-first page of daily version buckets."""
        # feed() validates/404s an unknown project and derives every version of
        # a live asset from the authoritative store; reuse it so the calendar
        # cannot drift from the feed or the version stats.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_VERSIONS)
        items = feed.items

        overall_versions: Counter[int] = Counter(item.version for item in items)
        by_version = [
            VersionNumberCount(version=number, count=overall_versions[number])
            for number in sorted(overall_versions)
        ]

        # Group versions by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[int]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.version)

        days: list[VersionCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_versions = Counter(grouped[day])
            days.append(
                VersionCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_version=[
                        VersionNumberCount(version=number, count=day_versions[number])
                        for number in sorted(day_versions)
                    ],
                )
            )

        newest_version = max(
            items,
            key=lambda item: (item.created_at, item.asset_id, item.version),
            default=None,
        )

        return VersionCalendar(
            days=days[:limit],
            total=len(days),
            total_versions=len(items),
            by_version=by_version,
            newest_version_at=newest_version.created_at if newest_version is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["VersionCalendarRepository"]
