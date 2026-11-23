"""Authoritative tag calendar repository.

The calendar buckets the authoritative tag projection by the UTC day each distinct
tag was last applied to a live asset, so the tag index, stats, feed and this daily
view can never drift: there is no second index to maintain and removing the router
leaves no collection behind.

The tag set, per-tag counts and recency come straight from ``TagFeedRepository``
(the same derivation ``/tags/feed`` reads), so the calendar agrees with the feed
and the index. A second pass over the authoritative assets attributes each tag's
newest application to one project for the per-project breakdown, using a stable
``(created_at, asset_id)`` tie-break so the wire shape is byte-for-byte identical
across the in-memory and SQLite adapters. Only days with tags are emitted (a client
maps them onto a calendar grid where absent days have zero activity), ordered
newest-first by ISO date for deterministic cross-backend paging. ``total``/
``total_tags`` and ``by_project`` describe the whole filtered scope before the
``limit`` page. An unknown ``project_id`` raises ``NotFoundError`` via the feed
for the shared 404 envelope; bounds are validated at the router (shared 422).

Mirrors ``frontend/src/types/tagCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.common import utcnow
from ..schemas.tag_calendar import TagCalendar, TagCalendarDay, TagCalendarProjectCount
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .tag_feed import TagFeedRepository

# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived tag.
_ALL_TAGS = 10**9


class TagCalendarRepository(BaseRepository):
    def __init__(self, feed: TagFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> TagCalendar:
        """Build a fresh newest-first page of daily tag buckets."""
        # feed() validates/404s an unknown project and derives every distinct tag
        # from the authoritative store; reuse it so the calendar cannot drift
        # from the tag index, stats or feed.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_TAGS)
        items = feed.items
        if not items:
            return TagCalendar(
                days=[],
                total=0,
                total_tags=0,
                by_project=[],
                newest_tag_at=None,
                generated_at=self.clock(),
            )

        # Attribute each tag's newest live asset to one project with a stable
        # (created_at, asset_id) tie-break, matching the feed's live-asset and
        # project-scope exclusion rules.
        newest_asset: dict[str, tuple[datetime, UUID, UUID]] = {}
        for asset in self._load_all(Collections.ASSETS, Asset):
            if asset.status == "deleted":
                continue
            if project_id is not None and asset.project_id != project_id:
                continue
            for tag in {tag for tag in asset.tags if tag}:
                key = (asset.created_at, asset.id)
                current = newest_asset.get(tag)
                if current is None or key > (current[0], current[1]):
                    newest_asset[tag] = (asset.created_at, asset.id, asset.project_id)

        def project_counts(tags: list[str]) -> list[TagCalendarProjectCount]:
            counts: dict[UUID, int] = defaultdict(int)
            for tag in tags:
                entry = newest_asset.get(tag)
                if entry is not None:
                    counts[entry[2]] += 1
            return [
                TagCalendarProjectCount(project_id=pid, tags=counts[pid])
                for pid in sorted(counts, key=lambda pid: (-counts[pid], str(pid)))
            ]

        # Group tags by the UTC day of their newest live-asset application (ISO
        # dates sort chronologically). ISO day ordering is deterministic, so the
        # page is identical across both storage adapters.
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.newest_asset_at.date().isoformat()
            grouped.setdefault(day, []).append(item.tag)

        days: list[TagCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            tags = grouped[day]
            days.append(
                TagCalendarDay(
                    date=day,
                    count=len(tags),
                    by_project=project_counts(tags),
                )
            )

        newest = max(items, key=lambda item: (item.newest_asset_at, item.tag))
        return TagCalendar(
            days=days[:limit],
            total=len(days),
            total_tags=len(items),
            by_project=project_counts([item.tag for item in items]),
            newest_tag_at=newest.newest_asset_at,
            generated_at=self.clock(),
        )


__all__ = ["TagCalendarRepository"]
