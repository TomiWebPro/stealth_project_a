"""Authoritative production-pipeline calendar repository.

The calendar buckets the same chain projection as
``PipelineFeedRepository.feed`` by the UTC calendar day of each chain's
``created_at``, so the feed, the stats snapshot and this daily view cannot
drift: there is no second index to maintain and removing the router leaves no
collection behind.

Each active day carries a zero-filled per-kind breakdown over the canonical
``PipelineKind`` order (training/shot/splat), giving a stable wire shape across
the in-memory and SQLite adapters. Only days with chains are emitted (a client
maps them onto a calendar grid where absent days have zero activity), ordered
newest-first by ISO date for deterministic cross-backend paging. ``total``/
``total_chains`` and ``by_kind`` describe the whole filtered scope before the
``limit`` page. Optional ``project_id``/``kind`` scopes narrow the same
derivation; bound/filter validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/pipelineCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.pipeline_calendar import PipelineCalendar, PipelineCalendarDay
from ..schemas.pipeline_calendar import PipelineCalendarKindCount
from ..schemas.pipeline_stats import PipelineKind
from .base import BaseRepository
from .pipeline_feed import PipelineFeedRepository

_KINDS = tuple(get_args(PipelineKind))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived chain.
_ALL_CHAINS = 10**9


class PipelineCalendarRepository(BaseRepository):
    def __init__(self, feed: PipelineFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        project_id: UUID | None = None,
        kind: PipelineKind | None = None,
        limit: int = 30,
    ) -> PipelineCalendar:
        """Build a fresh newest-first page of daily chain buckets."""
        # feed() derives every chain from the three authoritative chain
        # collections, so reusing it keeps the calendar in agreement with the
        # feed and the stats snapshot (including the unknown-project 404).
        feed = self.feed.feed(project_id=project_id, kind=kind, limit=_ALL_CHAINS)
        items = feed.items

        overall_kinds: Counter[str] = Counter(item.kind for item in items)
        by_kind = [
            PipelineCalendarKindCount(kind=kind_value, count=overall_kinds.get(kind_value, 0))
            for kind_value in _KINDS
        ]

        # Group chains by the UTC calendar day they were created (ISO dates sort
        # chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.kind)

        days: list[PipelineCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_kinds = Counter(grouped[day])
            days.append(
                PipelineCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_kind=[
                        PipelineCalendarKindCount(kind=kind_value, count=day_kinds.get(kind_value, 0))
                        for kind_value in _KINDS
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.created_at, str(item.chain_id)),
            default=None,
        )

        return PipelineCalendar(
            days=days[:limit],
            total=len(days),
            total_chains=feed.total,
            by_kind=by_kind,
            newest_chain_at=newest.created_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["PipelineCalendarRepository"]
