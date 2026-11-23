"""Authoritative lineage-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``LineageStatsRepository.stats`` supplies the whole-scope relationship/linked-asset
totals, the zero-filled relationship-type breakdown, the per-project breakdown and
the whole-scope newest-link recency, while ``LineageFeedRepository.feed`` supplies
the bounded newest-first recent relationships. Both derive from the same
``ASSET_RELATIONSHIPS``/``ASSETS`` collections (no persisted feed and no second
index), so removing this router leaves nothing behind.

Only ``recent_relationships`` is bounded by ``recent_limit``; the counts,
breakdowns and recency signal always describe the whole filtered scope. An
unknown ``project_id`` raises ``NotFoundError`` through both derivations so the
shared 404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/lineageDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.lineage_domain_overview import (
    LineageDomainOverview,
    LineageDomainOverviewCounts,
)
from .base import BaseRepository
from .lineage_feed import LineageFeedRepository
from .lineage_stats import LineageStatsRepository


class LineageDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: LineageStatsRepository,
        feed: LineageFeedRepository,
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
    ) -> LineageDomainOverview:
        """Build a fresh lineage snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # authoritative stores; the feed returns newest-first (created_at, id) with
        # a stable tie-break. recent_limit >= 1 is enforced at the router, so the
        # first feed row is always the newest relationship in scope.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return LineageDomainOverview(
            counts=LineageDomainOverviewCounts(
                total_relationships=stats.total_relationships,
                total_linked_assets=stats.total_linked_assets,
            ),
            by_type=stats.by_type,
            by_project=stats.by_project,
            recent_relationships=feed.items,
            # Whole-scope recency, never bounded by the recent_relationships page.
            newest_relationship_at=stats.newest_relationship_at,
            generated_at=self.clock(),
        )


__all__ = ["LineageDomainOverviewRepository"]
