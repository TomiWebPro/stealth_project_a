"""Authoritative orchestration-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``OrchestrationStatsRepository.stats`` supplies the whole-scope plan/run/work totals,
the zero-filled stage/project breakdowns and the newest-plan/run recency signals,
while ``OrchestrationFeedRepository.feed`` supplies the bounded newest-first recent
plans/runs. Both read the same two orchestration collections the ``/orchestration``
routers write, so there is no second index to maintain and removing this router
leaves no collection behind.

Only ``recent_items`` is bounded by ``recent_limit`` and narrowed by ``kind``; the
counts, breakdowns and recency signals always describe the whole filtered scope. An
unknown ``project_id`` raises the shared ``NotFoundError`` through the feed
derivation; bound validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/orchestrationOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.orchestration_feed import OrchestrationFeedKind
from ..schemas.orchestration_overview import OrchestrationOverview, OrchestrationOverviewCounts
from ..storage.base import DocumentStore
from .base import BaseRepository
from .orchestration_feed import OrchestrationFeedRepository
from .orchestration_stats import OrchestrationStatsRepository


class OrchestrationOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: OrchestrationStatsRepository,
        feed: OrchestrationFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        project_id: UUID | None = None,
        kind: OrchestrationFeedKind | None = None,
        recent_limit: int = 5,
    ) -> OrchestrationOverview:
        """Build a fresh orchestration snapshot combining the stats and feed views."""
        # The feed derivation validates an unknown project (shared 404) and returns
        # plans/runs newest-first with a deterministic (created_at, kind, id) order.
        feed = self.feed.feed(project_id=project_id, kind=kind, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return OrchestrationOverview(
            counts=OrchestrationOverviewCounts(
                plans=stats.total_plans,
                runs=stats.total_runs,
                steps=stats.total_steps,
                jobs_linked=stats.total_jobs_linked,
            ),
            by_stage=stats.by_stage,
            by_project=stats.by_project,
            recent_items=feed.items,
            newest_plan_at=stats.newest_plan_at,
            newest_run_at=stats.newest_run_at,
            generated_at=self.clock(),
        )


__all__ = ["OrchestrationOverviewRepository"]
