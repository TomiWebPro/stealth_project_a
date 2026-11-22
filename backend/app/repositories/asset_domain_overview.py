"""Authoritative asset-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``AssetStatsRepository.stats`` supplies the whole-scope asset/byte/version totals,
the zero-filled type/status breakdowns and the newest-asset recency signal, while
``AssetFeedRepository.feed`` supplies the bounded newest-first recent assets. Both
read the same ``ASSETS`` collection the ``/assets`` routers write, so there is no
second index to maintain and removing this router leaves no collection behind.

Only ``recent_assets`` is bounded by ``recent_limit``; the counts, breakdowns and
recency signal always describe the whole filtered scope. An unknown ``project_id``
raises the shared ``NotFoundError`` through both derivations; bound validation
happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/assetDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.asset_domain_overview import AssetDomainOverview, AssetDomainOverviewCounts
from ..schemas.common import utcnow
from ..storage.base import DocumentStore
from .asset_feed import AssetFeedRepository
from .asset_stats import AssetStatsRepository
from .base import BaseRepository


class AssetDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: AssetStatsRepository,
        feed: AssetFeedRepository,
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
    ) -> AssetDomainOverview:
        """Build a fresh asset snapshot combining the stats and feed views."""
        # Both derivations validate an unknown project (shared 404) and exclude
        # soft-deleted assets; the feed returns newest-first (created_at, asset_id).
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return AssetDomainOverview(
            counts=AssetDomainOverviewCounts(
                total=stats.total,
                total_size_bytes=stats.total_size_bytes,
                total_versions=stats.total_versions,
            ),
            by_type=stats.by_type,
            by_status=stats.by_status,
            recent_assets=feed.items,
            newest_asset_at=stats.newest_asset_at,
            generated_at=self.clock(),
        )


__all__ = ["AssetDomainOverviewRepository"]
