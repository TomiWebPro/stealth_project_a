"""Authoritative message-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``MessageStatsRepository.stats`` supplies the whole-scope totals, the zero-filled
role/status breakdowns, the per-conversation activity, the average content length
and the whole-scope newest-message recency, while ``MessageFeedRepository.feed``
supplies the bounded newest-first page of messages. Both derive from the same
authoritative ``MESSAGES``/``CONVERSATIONS``/``PROJECTS`` stores, so there is no
second index and removing this router leaves no collection behind.

Only ``recent_messages`` is bounded by ``recent_limit``; the counts, breakdowns,
average and recency signal always describe the whole filtered scope. Both
derivations apply ``conversation_id``/``project_id``/``role`` identically, so the
snapshot always agrees with the filtered ``/messages/feed`` and ``/messages/stats``
views. An unknown conversation/project raises ``NotFoundError`` through both
derivations so the shared 404 envelope is used; bound/filter validation happens at
the router (shared 422 envelope).

Mirrors ``frontend/src/types/messageDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation import MessageRole
from ..schemas.message_domain_overview import (
    MessageDomainOverview,
    MessageDomainOverviewCounts,
)
from .base import BaseRepository
from .message_feed import MessageFeedRepository
from .message_stats import MessageStatsRepository


class MessageDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: MessageStatsRepository,
        feed: MessageFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        conversation_id: UUID | None = None,
        project_id: UUID | None = None,
        role: MessageRole | None = None,
        recent_limit: int = 5,
    ) -> MessageDomainOverview:
        """Build a fresh message snapshot combining the stats and feed views."""
        # Both derivations scope identically and read the same authoritative
        # stores. The feed orders by (created_at, message_id) newest-first with a
        # stable tie-break. recent_limit >= 1 is enforced at the router, so the
        # first feed row is always the newest message in scope.
        feed = self.feed.feed(
            conversation_id=conversation_id,
            project_id=project_id,
            role=role,
            limit=recent_limit,
        )
        stats = self.stats.stats(
            conversation_id=conversation_id,
            project_id=project_id,
            role=role,
        )

        return MessageDomainOverview(
            counts=MessageDomainOverviewCounts(
                total=stats.total,
                total_conversations=stats.total_conversations,
                total_projects=stats.total_projects,
                total_attachments=stats.total_attachments,
            ),
            by_role=stats.by_role,
            by_status=stats.by_status,
            by_conversation=stats.by_conversation,
            recent_messages=feed.items,
            # Whole-scope signals, never bounded by the recent_messages page.
            newest_message_at=stats.newest_message_at,
            average_content_length=stats.average_content_length,
            generated_at=self.clock(),
        )


__all__ = ["MessageDomainOverviewRepository"]
