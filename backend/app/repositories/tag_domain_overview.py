"""Authoritative tag-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``TagStatsRepository.stats`` supplies the whole-scope tag-index totals, the
per-project breakdown and the most-used tag, while ``TagFeedRepository.feed``
supplies the bounded newest-first recent tags (with their per-tag counts and
newest-tagged-asset recency). Both read the same ``ASSETS`` collection, so there
is no second index to maintain and removing this router leaves no collection
behind. ``newest_tag_at`` is the first (newest) feed row's recency signal.

Only ``recent_tags`` is bounded by ``recent_limit``; the counts, breakdown,
most-used tag and recency signal always describe the whole filtered scope. An
unknown ``project_id`` raises ``NotFoundError`` through both derivations so the
shared 404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/tagDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.tag_domain_overview import (
    TagDomainOverview,
    TagDomainOverviewCounts,
)
from .base import BaseRepository
from .tag_feed import TagFeedRepository
from .tag_stats import TagStatsRepository


class TagDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: TagStatsRepository,
        feed: TagFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        project_id: UUID | None = None,
        recent_limit: int = 5,
    ) -> TagDomainOverview:
        """Build a fresh tag snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # ASSETS store; the feed returns newest-first (newest_asset_at, tag) with
        # a stable case-insensitive tie-break. recent_limit >= 1 is enforced at
        # the router, so the first feed row is always the newest tag in scope.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return TagDomainOverview(
            counts=TagDomainOverviewCounts(
                total_tags=stats.total_tags,
                tagged_assets=stats.tagged_assets,
                total_assignments=stats.total_assignments,
                most_used_count=stats.most_used_count,
            ),
            by_project=stats.by_project,
            recent_tags=feed.items,
            most_used_tag=stats.most_used_tag,
            newest_tag_at=feed.items[0].newest_asset_at if feed.items else None,
            generated_at=self.clock(),
        )


__all__ = ["TagDomainOverviewRepository"]
