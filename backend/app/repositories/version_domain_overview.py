"""Authoritative version-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``VersionStatsRepository.stats`` supplies the whole-scope version-record,
versioned-asset and revision totals, the by-version/per-project breakdowns and
the recency signal, while ``VersionFeedRepository.feed`` supplies the bounded
newest-first recent version records (with joined project/asset names). Both read
the same ``ASSET_VERSIONS`` collection, so there is no second index to maintain
and removing this router leaves no collection behind.

Only ``recent_versions`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/versionDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.version_domain_overview import (
    VersionDomainOverview,
    VersionDomainOverviewCounts,
)
from .base import BaseRepository
from .version_feed import VersionFeedRepository
from .version_stats import VersionStatsRepository


class VersionDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: VersionStatsRepository,
        feed: VersionFeedRepository,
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
    ) -> VersionDomainOverview:
        """Build a fresh version snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and exclude versions
        # of soft-deleted/unknown assets; the feed returns newest-first
        # (created_at, asset_id, version) with stable id tie-breaks.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return VersionDomainOverview(
            counts=VersionDomainOverviewCounts(
                total_versions=stats.total_versions,
                total_assets=stats.total_assets,
                revisions=stats.revisions,
            ),
            by_version=stats.by_version,
            by_project=stats.by_project,
            recent_versions=feed.items,
            newest_version_at=stats.newest_version_at,
            generated_at=self.clock(),
        )


__all__ = ["VersionDomainOverviewRepository"]
