"""Authoritative pipeline-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``PipelineStatsRepository.stats`` supplies the whole-scope chain/job/asset totals
and the zero-filled per-kind/per-project breakdowns, while
``PipelineFeedRepository.feed`` supplies the bounded newest-first recent chains
and the newest-chain recency. Both read the same three chain collections the
``/pipelines`` router lists, so there is no second index to maintain and removing
this router leaves no collection behind.

Only ``recent_chains`` is bounded by ``recent_limit``; the counts and breakdowns
always describe the whole filtered scope. An unknown ``project_id`` raises the
shared ``NotFoundError`` through the feed derivation; bound validation happens
at the router (shared 422 envelope).

Mirrors ``frontend/src/types/pipelineOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.pipeline_overview import PipelineOverview, PipelineOverviewCounts
from .base import BaseRepository
from .pipeline_feed import PipelineFeedRepository
from .pipeline_stats import PipelineStatsRepository


class PipelineOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: PipelineStatsRepository,
        feed: PipelineFeedRepository,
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
    ) -> PipelineOverview:
        """Build a fresh pipeline snapshot combining the stats and feed views."""
        # The feed derivation validates an unknown project (shared 404) and returns
        # chains newest-first, so the first item is the whole-scope newest chain.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        newest = feed.items[0] if feed.items else None

        return PipelineOverview(
            counts=PipelineOverviewCounts(
                chains=stats.total_chains,
                jobs=stats.total_jobs,
                assets=stats.total_assets,
            ),
            by_kind=stats.by_kind,
            by_project=stats.by_project,
            recent_chains=feed.items,
            newest_chain_at=newest.created_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["PipelineOverviewRepository"]
