"""Authoritative conversation calendar repository.

The calendar buckets the same conversation projection as
``ConversationFeedRepository.feed`` by the UTC calendar day of each conversation's
creation, so the feed, the conversation stats and this daily view can never drift:
there is no second index to maintain and removing the router leaves no collection
behind. The feed's last-message preview (derived from the authoritative
``MESSAGES`` store) supplies the per-day role breakdown.

Each active day carries a zero-filled last-message-role breakdown over the
canonical ``MessageRole`` order, giving a stable wire shape across the in-memory
and SQLite adapters. Only days with conversations are emitted (a client maps them
onto a calendar grid where absent days have zero activity), ordered newest-first
by ISO date for deterministic cross-backend paging. A conversation with no messages
has no last-message role: it still contributes to the day's ``count`` but to no
``by_role`` bucket. ``total``/``total_conversations`` and ``by_role`` describe the
whole filtered scope before the ``limit`` page. An unknown ``project_id`` raises
``NotFoundError`` via the feed for the shared 404 envelope; bounds are validated
at the router (shared 422 envelope).

Mirrors ``frontend/src/types/conversationCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation import MessageRole
from ..schemas.conversation_calendar import ConversationCalendar, ConversationCalendarDay
from ..schemas.conversation_stats import RoleMessageCount
from .base import BaseRepository
from .conversation_feed import ConversationFeedRepository

_ROLES = tuple(get_args(MessageRole))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived conversation.
_ALL_CONVERSATIONS = 10**9


class ConversationCalendarRepository(BaseRepository):
    def __init__(self, feed: ConversationFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> ConversationCalendar:
        """Build a fresh newest-first page of daily conversation buckets."""
        # feed() validates/404s an unknown project and derives every conversation
        # from the authoritative store; reuse it so the calendar cannot drift from
        # the feed or the conversation stats.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_CONVERSATIONS)
        items = feed.items

        overall_roles: Counter[str] = Counter(
            item.last_message_role for item in items if item.last_message_role is not None
        )
        by_role = [
            RoleMessageCount(role=role, count=overall_roles.get(role, 0))
            for role in _ROLES
        ]

        # Group conversations by their UTC creation day (ISO dates sort chronologically).
        grouped: dict[str, list[MessageRole | None]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.last_message_role)

        days: list[ConversationCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_roles = Counter(role for role in grouped[day] if role is not None)
            days.append(
                ConversationCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_role=[
                        RoleMessageCount(role=role, count=day_roles.get(role, 0))
                        for role in _ROLES
                    ],
                )
            )

        newest_conversation = max(
            items,
            key=lambda item: (item.created_at, str(item.conversation_id)),
            default=None,
        )

        return ConversationCalendar(
            days=days[:limit],
            total=len(days),
            total_conversations=feed.total,
            by_role=by_role,
            newest_conversation_at=(
                newest_conversation.created_at if newest_conversation is not None else None
            ),
            generated_at=self.clock(),
        )


__all__ = ["ConversationCalendarRepository"]
