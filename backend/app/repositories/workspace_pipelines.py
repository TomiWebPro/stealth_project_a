"""Authoritative workspace pipeline-board repository.

The board reuses the canonical pipeline derivations so it cannot drift:
``ChainOverviewRepository.overview`` supplies each row's chain identity and
whole-scope job/asset counts, while rows are paged from the same authoritative
chain feed ``PipelineFeedRepository.feed`` (backing ``/pipelines/feed``), which
orders chains deterministically by descending ``(created_at, chain_id)``. The
zero-filled ``by_kind``/``by_project`` breakdowns are taken verbatim from
``PipelineStatsRepository.stats`` (backing ``/pipelines/stats``) so the board
agrees with that snapshot for the same optional ``project_id`` scope. All reads
are fresh on every call — there is no second index to maintain and removing the
router leaves no collection behind.

``total`` counts every chain in the filtered scope before the ``limit`` page.
The optional ``project_id`` narrows the same derivation used by
``PipelineFeedRepository.feed`` (backing ``/pipelines/feed``) and
``PipelineStatsRepository.stats`` (backing ``/pipelines/stats``), so rows, total
and breakdowns all describe one consistent filtered scope; each row still agrees
with ``/pipelines/{chain_id}/overview``. An unknown project uses the shared 404
envelope; ``limit`` validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_pipelines import WorkspacePipelineBoard, WorkspacePipelineRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .chain_overview import ChainOverviewRepository
from .pipeline_feed import PipelineFeedRepository
from .pipeline_stats import PipelineStatsRepository

# The feed is derived from a small set of authoritative chain collections with
# no second index, so an effectively unlimited limit yields every chain in scope.
_ALL_CHAINS = 10**9


class WorkspacePipelinesRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        pipeline_feed: PipelineFeedRepository,
        pipeline_stats: PipelineStatsRepository,
        chain_overview: ChainOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.pipeline_feed = pipeline_feed
        self.pipeline_stats = pipeline_stats
        self.chain_overview = chain_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspacePipelineBoard:
        """Build a fresh, per-chain snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /pipelines/feed (including its project scope). Unbounded here so
        # `total` is the whole filtered scope; the router bounds `limit`.
        feed = self.pipeline_feed.feed(project_id=project_id, limit=_ALL_CHAINS)
        # Reuse the canonical stats derivation so the (filtered) breakdowns are
        # byte-for-byte the wire shapes /pipelines/stats emits.
        stats = self.pipeline_stats.stats(project_id=project_id)

        rows: list[WorkspacePipelineRow] = []
        for item in feed.items[:limit]:
            # Feed items come from the authoritative chain stores, so the
            # overview is always resolvable here. Reuse it verbatim for identity
            # and counts so each row agrees with GET /pipelines/{id}/overview.
            overview = self.chain_overview.overview(item.chain_id)
            rows.append(
                WorkspacePipelineRow(
                    chain_id=overview.chain_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    kind=overview.kind,
                    created_by=overview.created_by,
                    created_at=overview.created_at,
                    counts=overview.counts,
                )
            )

        return WorkspacePipelineBoard(
            chains=rows,
            total=feed.total,
            by_kind=stats.by_kind,
            by_project=stats.by_project,
            generated_at=self.clock(),
        )


__all__ = ["WorkspacePipelinesRepository"]
