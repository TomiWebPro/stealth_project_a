"""Authoritative event-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``EventStatsRepository.stats`` supplies the whole-scope event/job totals, the
zero-filled event-type breakdown, the per-job breakdown and the whole-scope
newest-event recency, while ``EventFeedRepository.feed`` supplies the bounded
newest-first recent events. Both derive from the same ``JOB_EVENTS`` collection
(no persisted feed and no second index), so removing this router leaves nothing
behind.

Only ``recent_events`` is bounded by ``recent_limit``; the counts, breakdowns and
recency always describe the whole filtered scope. An unknown ``project_id``
raises ``NotFoundError`` through both derivations so the shared 404 envelope is
used; bound validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/eventDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.event_domain_overview import (
    EventDomainOverview,
    EventDomainOverviewCounts,
)
from .base import BaseRepository
from .event_feed import EventFeedRepository
from .event_stats import EventStatsRepository


class EventDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: EventStatsRepository,
        feed: EventFeedRepository,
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
    ) -> EventDomainOverview:
        """Build a fresh event snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # authoritative event store; the feed returns newest-first
        # (timestamp, job_id, seq) with a stable tie-break. recent_limit >= 1 is
        # enforced at the router, so the first feed row is always the newest.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return EventDomainOverview(
            counts=EventDomainOverviewCounts(
                total_events=stats.total_events,
                total_jobs=stats.total_jobs,
            ),
            by_type=stats.by_type,
            by_job=stats.by_job,
            recent_events=feed.items,
            # Whole-scope recency, never bounded by the recent_events page.
            newest_event_at=stats.newest_event_at,
            generated_at=self.clock(),
        )


__all__ = ["EventDomainOverviewRepository"]
