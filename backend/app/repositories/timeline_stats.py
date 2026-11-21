"""Authoritative unified timeline statistics repository.

Timeline statistics are aggregated from the same cross-domain derivation as the
unified timeline feed (``TimelineRepository.timeline``), so the feed and the
snapshot can never drift: there is no second index to maintain and removing the
router leaves no collection behind.

``by_kind`` is zero-filled over the canonical timeline kinds so the wire shape is
identical across the in-memory and SQLite stores; ``by_project`` is sorted by
descending entry count then project id for deterministic cross-backend ordering.
An unknown ``project_id`` raises ``NotFoundError`` (via the feed) so the shared
404 envelope is used, matching the other project-scoped routers.

Mirrors ``frontend/src/types/timelineStats.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.timeline import TimelineKind, TimelineKindCount
from ..schemas.timeline_stats import (
    TimelineProjectCount,
    TimelineStats,
)
from .base import BaseRepository
from .timeline import TimelineRepository

_KINDS = tuple(get_args(TimelineKind))
# The feed caps its page at the HTTP layer (Query le=100); the repository itself
# has no cap, so an effectively unlimited limit yields every derived entry.
_ALL_ENTRIES = 10**9


class TimelineStatsRepository(BaseRepository):
    def __init__(self, timeline: TimelineRepository, clock=utcnow) -> None:
        super().__init__(timeline.store, clock)
        self.timeline = timeline

    def stats(self, *, project_id: UUID | None = None) -> TimelineStats:
        """Build fresh timeline metrics, optionally scoped to a project."""
        # timeline() validates/404s an unknown project and derives every entry from
        # the authoritative stores; reuse it so stats and the feed stay in sync.
        feed = self.timeline.timeline(project_id=project_id, limit=_ALL_ENTRIES)
        entries = feed.items

        kind_counts: Counter[str] = Counter(entry.kind for entry in entries)
        by_kind = [
            TimelineKindCount(kind=kind, count=kind_counts.get(kind, 0))
            for kind in _KINDS
        ]

        entries_by_project: Counter[UUID] = Counter()
        for entry in entries:
            if entry.project_id is not None:
                entries_by_project[entry.project_id] += 1
        by_project = [
            TimelineProjectCount(
                project_id=current_id,
                entries=entries_by_project.get(current_id, 0),
            )
            for current_id in sorted(
                entries_by_project,
                key=lambda item: (-entries_by_project[item], str(item)),
            )
        ]

        newest_entry = max(
            entries,
            key=lambda entry: (entry.occurred_at, str(entry.id)),
            default=None,
        )

        return TimelineStats(
            total_entries=feed.total,
            total_projects=len(entries_by_project),
            by_kind=by_kind,
            by_project=by_project,
            newest_entry_at=newest_entry.occurred_at if newest_entry is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["TimelineStatsRepository"]
