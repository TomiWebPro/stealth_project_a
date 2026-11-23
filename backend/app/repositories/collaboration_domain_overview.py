"""Authoritative collaboration-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``CollaborationStatsRepository.stats`` supplies the whole-scope
presence/comment/participant totals, the zero-filled presence-state breakdown,
the per-project breakdown and the two whole-scope recency signals, while
``CollaborationFeedRepository.feed`` supplies the bounded newest-first recent
signals. Both derive from the same ``PRESENCE``/``COMMENTS`` collections (no
persisted feed and no second index), so removing this router leaves nothing
behind.

Only ``recent_signals`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signals always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/collaborationDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.collaboration_domain_overview import (
    CollaborationDomainOverview,
    CollaborationDomainOverviewCounts,
)
from ..schemas.common import utcnow
from .base import BaseRepository
from .collaboration_feed import CollaborationFeedRepository
from .collaboration_stats import CollaborationStatsRepository


class CollaborationDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: CollaborationStatsRepository,
        feed: CollaborationFeedRepository,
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
    ) -> CollaborationDomainOverview:
        """Build a fresh collaboration snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # authoritative stores; the feed returns newest-first
        # (occurred_at, signal_id, signal, project_id) with a stable tie-break.
        # recent_limit >= 1 is enforced at the router, so the first feed row is
        # always the newest signal in scope.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return CollaborationDomainOverview(
            counts=CollaborationDomainOverviewCounts(
                total_presence=stats.total_presence,
                total_comments=stats.total_comments,
                total_participants=stats.total_participants,
            ),
            by_state=stats.by_state,
            by_project=stats.by_project,
            recent_signals=feed.items,
            # Whole-scope recency, never bounded by the recent_signals page.
            newest_presence_at=stats.newest_presence_at,
            newest_comment_at=stats.newest_comment_at,
            generated_at=self.clock(),
        )


__all__ = ["CollaborationDomainOverviewRepository"]
