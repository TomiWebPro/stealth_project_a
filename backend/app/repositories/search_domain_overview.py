"""Authoritative search-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``SearchStatsRepository.stats`` supplies the whole-scope document total, the
zero-filled per-kind breakdown and the whole-scope newest-document recency, while
``SearchFeedRepository.feed`` supplies the bounded newest-first page of
searchable documents. Both derive from the same authoritative
project/asset/conversation stores, so there is no second index and removing this
router leaves no collection behind.

Only ``recent_documents`` is bounded by ``recent_limit``; the count, breakdown
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/searchDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.search_domain_overview import (
    SearchDomainOverview,
    SearchDomainOverviewCounts,
)
from .base import BaseRepository
from .search_feed import SearchFeedRepository
from .search_stats import SearchStatsRepository


class SearchDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: SearchStatsRepository,
        feed: SearchFeedRepository,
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
    ) -> SearchDomainOverview:
        """Build a fresh search snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # authoritative stores; the feed orders by (updated_at, kind, id) newest-
        # first with a stable tie-break. recent_limit >= 1 is enforced at the
        # router, so the first feed row is always the newest document in scope.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return SearchDomainOverview(
            counts=SearchDomainOverviewCounts(
                total_documents=stats.total_documents,
            ),
            by_kind=stats.by_kind,
            recent_documents=feed.items,
            # Whole-scope recency, never bounded by the recent_documents page.
            newest_document_at=stats.newest_document_at,
            generated_at=self.clock(),
        )


__all__ = ["SearchDomainOverviewRepository"]
