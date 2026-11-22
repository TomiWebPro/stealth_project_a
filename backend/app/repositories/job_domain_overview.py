"""Authoritative job-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``JobStatsRepository.stats`` supplies the whole-scope job totals, the zero-filled
status/per-operation breakdowns and the success/in-flight/completed/timing
signals, while ``JobFeedRepository.feed`` supplies the bounded newest-first
recent jobs. Both read the same ``JOBS`` collection the ``/jobs`` routers write,
so there is no second index to maintain and removing this router leaves no
collection behind.

Only ``recent_jobs`` is bounded by ``recent_limit``; the counts, breakdowns and
signals always describe the whole filtered scope. An unknown ``project_id``
raises the shared ``NotFoundError`` through both derivations; bound validation
happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/jobDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.job_domain_overview import JobDomainOverview, JobDomainOverviewCounts
from .base import BaseRepository
from .job_feed import JobFeedRepository
from .job_stats import JobStatsRepository


class JobDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: JobStatsRepository,
        feed: JobFeedRepository,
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
    ) -> JobDomainOverview:
        """Build a fresh job snapshot combining the stats and feed views."""
        # Both derivations validate an unknown project (shared 404); the feed
        # returns newest-first (created_at, job_id) with a stable id tie-break.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return JobDomainOverview(
            counts=JobDomainOverviewCounts(
                total=stats.total,
                in_flight=stats.in_flight,
                completed=stats.completed,
                success_rate=stats.success_rate,
                average_duration_seconds=stats.average_duration_seconds,
            ),
            by_status=stats.by_status,
            by_operation=stats.by_operation,
            recent_jobs=feed.items,
            generated_at=self.clock(),
        )


__all__ = ["JobDomainOverviewRepository"]
