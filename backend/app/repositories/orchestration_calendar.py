"""Authoritative orchestration calendar repository.

The calendar buckets the same plan/run projection as
``OrchestrationFeedRepository.feed`` by the UTC calendar day of each item's
``created_at``, so the feed, the stats snapshot and this daily view cannot drift:
there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-kind breakdown over the canonical
``OrchestrationFeedKind`` order (plan/run), giving a stable wire shape across the
in-memory and SQLite adapters. Only days with plans/runs are emitted (a client
maps them onto a calendar grid where absent days have zero activity), ordered
newest-first by ISO date for deterministic cross-backend paging.
``total``/``total_items`` and ``by_kind`` describe the whole filtered scope before
the ``limit`` page. An unknown ``project_id`` raises ``NotFoundError`` via the
feed for the shared 404 envelope; bounds are validated at the router (shared 422
envelope).

Mirrors ``frontend/src/types/orchestrationCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.orchestration_calendar import (
    OrchestrationCalendar,
    OrchestrationCalendarDay,
    OrchestrationCalendarKindCount,
)
from ..schemas.orchestration_feed import OrchestrationFeedKind
from .base import BaseRepository
from .orchestration_feed import OrchestrationFeedRepository

_KINDS = tuple(get_args(OrchestrationFeedKind))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived item.
_ALL_ITEMS = 10**9


class OrchestrationCalendarRepository(BaseRepository):
    def __init__(self, feed: OrchestrationFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        kind: OrchestrationFeedKind | None = None,
        limit: int = 30,
    ) -> OrchestrationCalendar:
        """Build a fresh newest-first page of daily plan/run buckets."""
        # feed() validates/404s an unknown project and derives every plan/run from
        # the authoritative stores; reuse it so the calendar cannot drift from
        # the feed or the stats snapshot.
        feed = self.feed.feed(project_id=project_id, kind=kind, limit=_ALL_ITEMS)
        items = feed.items

        overall_kinds: Counter[str] = Counter(item.kind for item in items)
        by_kind = [
            OrchestrationCalendarKindCount(kind=kind_value, count=overall_kinds.get(kind_value, 0))
            for kind_value in _KINDS
        ]

        # Group plans/runs by the UTC calendar day of their creation time
        # (ISO dates sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.kind)

        days: list[OrchestrationCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_kinds = Counter(grouped[day])
            days.append(
                OrchestrationCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_kind=[
                        OrchestrationCalendarKindCount(
                            kind=kind_value, count=day_kinds.get(kind_value, 0)
                        )
                        for kind_value in _KINDS
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.created_at, item.kind, str(item.id)),
            default=None,
        )

        return OrchestrationCalendar(
            days=days[:limit],
            total=len(days),
            total_items=feed.total,
            by_kind=by_kind,
            newest_item_at=newest.created_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["OrchestrationCalendarRepository"]
