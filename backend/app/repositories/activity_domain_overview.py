"""Authoritative activity-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``ActivityStatsRepository.stats`` supplies the whole-scope event/participant
totals, the zero-filled per-kind breakdown, the per-project activity breakdown and
the whole-scope newest-event recency, while ``ActivityRepository.feed`` supplies
the bounded newest-first recent events. Both derive from the same authoritative
stores (no persisted feed and no second index), so removing this router leaves
nothing behind.

Only ``recent_events`` is bounded by ``recent_limit``; the counts, breakdowns and
recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared 404
envelope is used; bound validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/activityDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.activity_domain_overview import (
    ActivityDomainOverview,
    ActivityDomainOverviewCounts,
)
from ..schemas.common import utcnow
from .activity import ActivityRepository
from .activity_stats import ActivityStatsRepository
from .base import BaseRepository


class ActivityDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: ActivityStatsRepository,
        feed: ActivityRepository,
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
    ) -> ActivityDomainOverview:
        """Build a fresh activity snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # authoritative stores; the feed returns newest-first (timestamp, id) with
        # a stable tie-break. recent_limit >= 1 is enforced at the router, so the
        # first feed row is always the newest event in scope.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return ActivityDomainOverview(
            counts=ActivityDomainOverviewCounts(
                total_events=stats.total_events,
                total_participants=stats.total_participants,
            ),
            by_kind=stats.by_kind,
            by_project=stats.by_project,
            recent_events=feed.events,
            # Whole-scope recency, never bounded by the recent_events page.
            newest_event_at=stats.newest_event_at,
            generated_at=self.clock(),
        )


__all__ = ["ActivityDomainOverviewRepository"]
