"""Authoritative retry-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``RetryStatsRepository.stats`` supplies the whole-scope retry/job totals, the
zero-filled per-status breakdown, the per-project activity breakdown and the
whole-scope newest-retry recency, while ``RetryFeedRepository.feed`` supplies the
bounded newest-first page of retried jobs. Both derive from the same authoritative
``JOB_RETRIES`` ledger joined to jobs/projects, so there is no second index and
removing this router leaves no collection behind.

Only ``recent_retries`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/retryDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.retry_domain_overview import (
    RetryDomainOverview,
    RetryDomainOverviewCounts,
)
from .base import BaseRepository
from .retry_feed import RetryFeedRepository
from .retry_stats import RetryStatsRepository


class RetryDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: RetryStatsRepository,
        feed: RetryFeedRepository,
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
    ) -> RetryDomainOverview:
        """Build a fresh retry snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # authoritative ledger; the feed orders by (retried_at, job_id) newest-
        # first with a stable tie-break. recent_limit >= 1 is enforced at the
        # router, so the first feed row is always the newest retry in scope.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return RetryDomainOverview(
            counts=RetryDomainOverviewCounts(
                total_retries=stats.total_retries,
                total_jobs=stats.total_jobs,
            ),
            by_status=stats.by_status,
            by_project=stats.by_project,
            recent_retries=feed.items,
            # Whole-scope recency, never bounded by the recent_retries page.
            newest_retry_at=stats.newest_retry_at,
            generated_at=self.clock(),
        )


__all__ = ["RetryDomainOverviewRepository"]
