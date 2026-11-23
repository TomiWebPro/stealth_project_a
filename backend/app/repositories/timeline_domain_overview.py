"""Authoritative timeline-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``TimelineStatsRepository.stats`` supplies the whole-scope entry/project totals,
the zero-filled kind and per-project breakdowns and the newest-entry recency,
while ``TimelineRepository.timeline`` supplies a bounded newest-first page of
entries. Both derive the same cross-domain stream from the authoritative stores,
so there is no second index to maintain and removing this router leaves no
collection behind.

Only ``recent_entries`` is bounded by ``recent_limit`` and narrowed by ``kind``;
the counts, breakdowns and recency always describe the whole filtered scope. An
unknown ``project_id`` raises ``NotFoundError`` through the feed derivation (shared
404 envelope); bound validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/timelineDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.timeline import TimelineKind
from ..schemas.timeline_domain_overview import (
    TimelineDomainOverview,
    TimelineDomainOverviewCounts,
)
from .base import BaseRepository
from .timeline import TimelineRepository
from .timeline_stats import TimelineStatsRepository


class TimelineDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: TimelineStatsRepository,
        timeline: TimelineRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(timeline.store, clock)
        self.stats = stats
        self.timeline = timeline

    def overview(
        self,
        *,
        project_id: UUID | None = None,
        kind: TimelineKind | None = None,
        recent_limit: int = 5,
    ) -> TimelineDomainOverview:
        """Build a fresh timeline snapshot combining the stats and feed views."""
        # timeline() validates an unknown project (shared 404) and derives entries
        # newest-first with the deterministic (occurred_at, kind, id) tie-break.
        feed = self.timeline.timeline(kind=kind, project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return TimelineDomainOverview(
            counts=TimelineDomainOverviewCounts(
                total_entries=stats.total_entries,
                total_projects=stats.total_projects,
            ),
            by_kind=stats.by_kind,
            by_project=stats.by_project,
            recent_entries=feed.items,
            newest_entry_at=stats.newest_entry_at,
            generated_at=self.clock(),
        )


__all__ = ["TimelineDomainOverviewRepository"]
