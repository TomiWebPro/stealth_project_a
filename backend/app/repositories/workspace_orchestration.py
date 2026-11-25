"""Authoritative workspace orchestration-board repository.

The board reuses the canonical orchestration derivations so it cannot drift:
``OrchestrationFeedRepository.feed`` supplies the rows and their newest-first
``(created_at, kind, id)`` order (backing ``/orchestration/feed``),
``OrchestrationStatsRepository.stats`` supplies the zero-filled ``by_stage``
breakdown (backing ``/orchestration/stats``), and ``PlanOverviewRepository`` /
``RunOverviewRepository`` supply each row's whole-entry count block (backing
``/orchestration/plans/{id}/overview`` and ``/orchestration/runs/{id}/overview``).
All reads are fresh on every call — there is no second index to maintain and
removing the router leaves no collection behind.

``total`` counts every entry in the filtered scope before the ``limit`` page. An
optional ``project_id`` scope narrows rows and ``total`` together (and an unknown
project raises ``NotFoundError`` for the shared 404 envelope, matching the feed);
an optional ``kind`` narrows rows and ``total`` only, while ``by_stage`` still
describes the whole project scope. Because every row comes from the canonical
feed, its matching overview always resolves, so no fallback counts are needed.
Validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.orchestration_feed import OrchestrationFeedKind
from ..schemas.workspace_orchestration import (
    WorkspaceOrchestrationBoard,
    WorkspaceOrchestrationRow,
)
from ..storage.base import DocumentStore
from .base import BaseRepository
from .orchestration_feed import OrchestrationFeedRepository
from .orchestration_stats import OrchestrationStatsRepository
from .plan_overview import PlanOverviewRepository
from .run_overview import RunOverviewRepository

# The feed caps its HTTP page (Query le=100); the repository itself has no cap, so
# an effectively unlimited limit yields every entry before the router's page.
_ALL_ITEMS = 10**9
# Row projections do not need the overview's sibling page; only the whole-entry
# count block is surfaced by the board.
_NO_RECENTS = 0


class WorkspaceOrchestrationRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        orchestration_feed: OrchestrationFeedRepository,
        orchestration_stats: OrchestrationStatsRepository,
        plan_overview: PlanOverviewRepository,
        run_overview: RunOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.orchestration_feed = orchestration_feed
        self.orchestration_stats = orchestration_stats
        self.plan_overview = plan_overview
        self.run_overview = run_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        kind: OrchestrationFeedKind | None = None,
        limit: int = 50,
    ) -> WorkspaceOrchestrationBoard:
        """Build a fresh, per-entry snapshot page from authoritative data."""
        # Reuse the canonical feed derivation so rows/order/total cannot drift
        # from /orchestration/feed. Unbounded here; the router bounds `limit`.
        feed = self.orchestration_feed.feed(
            project_id=project_id, kind=kind, limit=_ALL_ITEMS
        )
        # Reuse the stats derivation so the breakdown agrees with
        # /orchestration/stats for the same optional project scope (kind narrows
        # rows only).
        stats = self.orchestration_stats.stats(project_id=project_id)

        rows: list[WorkspaceOrchestrationRow] = []
        for item in feed.items[:limit]:
            # Every row comes from the same feed the single-entry overviews read,
            # so its overview always resolves and its counts agree with that view.
            if item.kind == "plan":
                counts = self.plan_overview.overview(
                    item.plan_id, recent_limit=_NO_RECENTS
                ).counts
                plan_counts, run_counts = counts, None
            else:
                counts = self.run_overview.overview(
                    item.run_id, recent_limit=_NO_RECENTS
                ).counts
                plan_counts, run_counts = None, counts
            rows.append(
                WorkspaceOrchestrationRow(
                    id=item.id,
                    kind=item.kind,
                    plan_id=item.plan_id,
                    run_id=item.run_id,
                    project_id=item.project_id,
                    project_name=item.project_name,
                    goal=item.goal,
                    stage=item.stage,
                    created_at=item.created_at,
                    plan_counts=plan_counts,
                    run_counts=run_counts,
                )
            )

        return WorkspaceOrchestrationBoard(
            entries=rows,
            total=feed.total,
            by_stage=stats.by_stage,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceOrchestrationRepository"]
