"""Authoritative comment calendar repository.

The calendar buckets the same comment projection as ``CommentFeedRepository.feed``
by UTC calendar day, so the feed, the comment stats and this daily view can never
drift: there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled asset/project reference breakdown (shared
with ``/comments/stats``), giving a stable wire shape across the in-memory and
SQLite adapters. Only days with comments are emitted (a client maps them onto a
calendar grid where absent days have zero activity), ordered newest-first by ISO
date for deterministic cross-backend paging. ``total``/``total_comments`` and
``by_reference`` describe the whole filtered scope before the ``limit`` page. An
unknown ``project_id`` raises ``NotFoundError`` via the feed for the shared 404
envelope; bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/commentCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.comment_calendar import CommentCalendar, CommentCalendarDay
from ..schemas.comment_stats import CommentReference, CommentReferenceCount
from ..schemas.common import utcnow
from .base import BaseRepository
from .comment_feed import CommentFeedRepository

_REFERENCES = tuple(get_args(CommentReference))
_ASSET_REFERENCE = "asset"
_PROJECT_REFERENCE = "project"
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived comment.
_ALL_COMMENTS = 10**9


class CommentCalendarRepository(BaseRepository):
    def __init__(self, feed: CommentFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 30,
    ) -> CommentCalendar:
        """Build a fresh newest-first page of daily comment buckets."""
        # feed() validates/404s an unknown project and derives every comment from
        # the authoritative store; reuse it so the calendar cannot drift from the
        # feed or the comment stats.
        feed = self.feed.feed(project_id=project_id, limit=_ALL_COMMENTS)
        items = feed.items

        overall_references: Counter[str] = Counter(
            _ASSET_REFERENCE if item.asset_id is not None else _PROJECT_REFERENCE
            for item in items
        )
        by_reference = [
            CommentReferenceCount(reference=reference, count=overall_references.get(reference, 0))
            for reference in _REFERENCES
        ]

        # Group comments by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            reference = _ASSET_REFERENCE if item.asset_id is not None else _PROJECT_REFERENCE
            grouped.setdefault(day, []).append(reference)

        days: list[CommentCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_references = Counter(grouped[day])
            days.append(
                CommentCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_reference=[
                        CommentReferenceCount(
                            reference=reference, count=day_references.get(reference, 0)
                        )
                        for reference in _REFERENCES
                    ],
                )
            )

        newest_comment = max(
            items,
            key=lambda item: (item.created_at, item.comment_id),
            default=None,
        )

        return CommentCalendar(
            days=days[:limit],
            total=len(days),
            total_comments=feed.total,
            by_reference=by_reference,
            newest_comment_at=newest_comment.created_at if newest_comment is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["CommentCalendarRepository"]
