"""Authoritative project-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``ProjectStatsRepository.stats`` supplies the whole-scope portfolio totals, the
zero-filled lifecycle breakdown and the newest-project recency signal, while
``ProjectFeedRepository.feed`` supplies the bounded newest-first recent projects.
Both read the same ``PROJECTS`` collection the ``/projects`` routers write, so
there is no second index to maintain and removing this router leaves no
collection behind.

Only ``recent_projects`` is bounded by ``recent_limit``; the counts, breakdown and
recency signal always describe the whole filtered scope. An unknown-but-valid
``org_id`` yields a zero-filled snapshot through both derivations (matching
``/projects?org_id=``); bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/projectDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.project_domain_overview import ProjectDomainOverview, ProjectDomainOverviewCounts
from .base import BaseRepository
from .project_feed import ProjectFeedRepository
from .project_stats import ProjectStatsRepository


class ProjectDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: ProjectStatsRepository,
        feed: ProjectFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        org_id: UUID | None = None,
        recent_limit: int = 5,
    ) -> ProjectDomainOverview:
        """Build a fresh project snapshot combining the stats and feed views."""
        # Both derivations scope identically to org_id; the feed returns
        # newest-first (created_at, project_id) with a stable id tie-break.
        feed = self.feed.feed(org_id=org_id, limit=recent_limit)
        stats = self.stats.stats(org_id=org_id)

        return ProjectDomainOverview(
            counts=ProjectDomainOverviewCounts(
                total=stats.total,
                active=stats.active,
                archived=stats.archived,
                total_assets=stats.total_assets,
                total_conversations=stats.total_conversations,
                total_jobs=stats.total_jobs,
                average_assets_per_project=stats.average_assets_per_project,
                average_jobs_per_project=stats.average_jobs_per_project,
            ),
            by_lifecycle=stats.by_lifecycle,
            recent_projects=feed.items,
            newest_project_at=stats.newest_project_at,
            generated_at=self.clock(),
        )


__all__ = ["ProjectDomainOverviewRepository"]
