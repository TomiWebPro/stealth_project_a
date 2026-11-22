"""Authoritative search-document calendar repository.

The calendar buckets the same searchable-document projection as
``SearchFeedRepository.feed`` by the UTC calendar day of each document's
``updated_at``, so the feed, the stats snapshot and this daily view cannot
drift: there is no second index to maintain and removing the router leaves no
collection behind. Soft-deleted assets are excluded by the feed exactly as
``/search`` and ``/search/stats`` do.

Each active day carries a zero-filled per-kind breakdown over the canonical
``SearchResultKind`` order (reusing the ``SearchKindCount`` contract from
``/search/stats``), giving a stable wire shape across the in-memory and SQLite
adapters. Only days with documents are emitted (a client maps them onto a
calendar grid where absent days have zero activity), ordered newest-first by
ISO date for deterministic cross-backend paging. ``total``/
``total_documents`` and ``by_kind`` describe the whole filtered scope before the
``limit`` page. An unknown ``project_id`` raises ``NotFoundError`` via the feed
for the shared 404 envelope; bounds are validated at the router (shared 422
envelope).

Mirrors ``frontend/src/types/searchCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.search import SearchResultKind
from ..schemas.search_calendar import SearchCalendar, SearchCalendarDay
from ..schemas.search_stats import SearchKindCount
from .base import BaseRepository
from .search_feed import SearchFeedRepository

_KINDS = tuple(get_args(SearchResultKind))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived document.
_ALL_DOCUMENTS = 10**9


class SearchCalendarRepository(BaseRepository):
    def __init__(self, feed: SearchFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        kind: SearchResultKind | None = None,
        limit: int = 30,
    ) -> SearchCalendar:
        """Build a fresh newest-first page of daily searchable-document buckets."""
        # feed() validates/404s an unknown project and derives every searchable
        # document from the authoritative stores; reuse it so the calendar cannot
        # drift from the feed or the stats snapshot.
        feed = self.feed.feed(project_id=project_id, kind=kind, limit=_ALL_DOCUMENTS)
        items = feed.items

        overall_kinds: Counter[str] = Counter(item.kind for item in items)
        by_kind = [
            SearchKindCount(kind=kind_value, count=overall_kinds.get(kind_value, 0))
            for kind_value in _KINDS
        ]

        # Group documents by their UTC calendar day (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.updated_at.date().isoformat()
            grouped.setdefault(day, []).append(item.kind)

        days: list[SearchCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_kinds = Counter(grouped[day])
            days.append(
                SearchCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_kind=[
                        SearchKindCount(kind=kind_value, count=day_kinds.get(kind_value, 0))
                        for kind_value in _KINDS
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.updated_at, item.kind, str(item.id)),
            default=None,
        )

        return SearchCalendar(
            days=days[:limit],
            total=len(days),
            total_documents=feed.total,
            by_kind=by_kind,
            newest_document_at=newest.updated_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["SearchCalendarRepository"]
