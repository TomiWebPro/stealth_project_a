"""Authoritative message calendar repository.

The calendar buckets the same message projection as ``MessageFeedRepository.feed``
by the UTC calendar day of each message's creation, so the feed, the message stats
and this daily view can never drift: there is no second index to maintain and
removing the router leaves no collection behind. The feed already joins messages to
their parent conversations for project attribution (skipping orphans) and applies
the conversation/project/role scopes, so the calendar inherits identical filtering
and 404 behaviour.

Each active day carries a zero-filled message-role breakdown over the canonical
``MessageRole`` order, giving a stable wire shape across the in-memory and SQLite
adapters. Only days with messages are emitted (a client maps them onto a calendar
grid where absent days have zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_messages`` and ``by_role``
describe the whole filtered scope before the ``limit`` page. An unknown
``project_id``/``conversation_id`` raises ``NotFoundError`` via the feed for the
shared 404 envelope; bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/messageCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation import MessageRole
from ..schemas.message_calendar import MessageCalendar, MessageCalendarDay
from ..schemas.conversation_stats import RoleMessageCount
from .base import BaseRepository
from .message_feed import MessageFeedRepository

_ROLES = tuple(get_args(MessageRole))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived message.
_ALL_MESSAGES = 10**9


class MessageCalendarRepository(BaseRepository):
    def __init__(self, feed: MessageFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        conversation_id: UUID | None = None,
        project_id: UUID | None = None,
        role: MessageRole | None = None,
        limit: int = 30,
    ) -> MessageCalendar:
        """Build a fresh newest-first page of daily message buckets."""
        # feed() validates/404s unknown projects/conversations and derives every
        # message from the authoritative stores; reuse it so the calendar cannot
        # drift from the feed or the message stats.
        feed = self.feed.feed(
            conversation_id=conversation_id,
            project_id=project_id,
            role=role,
            limit=_ALL_MESSAGES,
        )
        items = feed.items

        overall_roles: Counter[str] = Counter(item.role for item in items)
        by_role = [
            RoleMessageCount(role=bucket, count=overall_roles.get(bucket, 0))
            for bucket in _ROLES
        ]

        # Group messages by their UTC creation day (ISO dates sort chronologically).
        grouped: dict[str, list[MessageRole]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.role)

        days: list[MessageCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_roles = Counter(grouped[day])
            days.append(
                MessageCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_role=[
                        RoleMessageCount(role=bucket, count=day_roles.get(bucket, 0))
                        for bucket in _ROLES
                    ],
                )
            )

        newest_message = max(
            items,
            key=lambda item: (item.created_at, str(item.message_id)),
            default=None,
        )

        return MessageCalendar(
            days=days[:limit],
            total=len(days),
            total_messages=feed.total,
            by_role=by_role,
            newest_message_at=(
                newest_message.created_at if newest_message is not None else None
            ),
            generated_at=self.clock(),
        )


__all__ = ["MessageCalendarRepository"]
