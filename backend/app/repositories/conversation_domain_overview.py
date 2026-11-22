"""Authoritative conversation-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``ConversationStatsRepository.stats`` supplies the whole-scope conversation/message
totals, the zero-filled message role/status breakdowns and the activity recency
signal, while ``ConversationFeedRepository.feed`` supplies the bounded newest-first
recent conversations (with last-message previews). Both read the same
``CONVERSATIONS``/``MESSAGES`` collections the ``/conversations`` routers write, so
there is no second index to maintain and removing this router leaves no collection
behind.

Only ``recent_conversations`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared 404
envelope is used; bound validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/conversationDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation_domain_overview import (
    ConversationDomainOverview,
    ConversationDomainOverviewCounts,
)
from .base import BaseRepository
from .conversation_feed import ConversationFeedRepository
from .conversation_stats import ConversationStatsRepository


class ConversationDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: ConversationStatsRepository,
        feed: ConversationFeedRepository,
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
    ) -> ConversationDomainOverview:
        """Build a fresh conversation snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id; the feed returns
        # newest-first (updated_at, conversation_id) with a stable id tie-break.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return ConversationDomainOverview(
            counts=ConversationDomainOverviewCounts(
                total_conversations=stats.total_conversations,
                total_messages=stats.total_messages,
                average_messages_per_conversation=stats.average_messages_per_conversation,
            ),
            by_role=stats.by_role,
            by_status=stats.by_status,
            recent_conversations=feed.items,
            last_activity_at=stats.last_activity_at,
            generated_at=self.clock(),
        )


__all__ = ["ConversationDomainOverviewRepository"]
