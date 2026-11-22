"""Authoritative publish-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``PublishStatsRepository.stats`` supplies the whole-scope published-asset and
delivered-byte totals, the by-version/per-project breakdowns and the publish
recency signal, while ``PublishFeedRepository.feed`` supplies the bounded
newest-first recent deliverables (with joined project names). Both read the same
``ASSETS`` receipts the publish service writes, so there is no second index to
maintain and removing this router leaves no collection behind.

Only ``recent_publishes`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/publishDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.publish_domain_overview import (
    PublishDomainOverview,
    PublishDomainOverviewCounts,
)
from .base import BaseRepository
from .publish_feed import PublishFeedRepository
from .publish_stats import PublishStatsRepository


class PublishDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: PublishStatsRepository,
        feed: PublishFeedRepository,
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
    ) -> PublishDomainOverview:
        """Build a fresh publish snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id; the feed returns
        # newest-first (published_at, asset_id) with a stable id tie-break.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return PublishDomainOverview(
            counts=PublishDomainOverviewCounts(
                total_published=stats.total_published,
                total_bytes=stats.total_bytes,
            ),
            by_version=stats.by_version,
            by_project=stats.by_project,
            recent_publishes=feed.items,
            newest_published_at=stats.newest_published_at,
            generated_at=self.clock(),
        )


__all__ = ["PublishDomainOverviewRepository"]
