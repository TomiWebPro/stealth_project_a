"""Authoritative workspace timeline-board repository.

The board reuses the canonical timeline derivations so it cannot drift:
``TimelineRepository.timeline`` supplies the rows and their newest-first
``(occurred_at, kind, id)`` order (backing ``/timeline``),
``TimelineStatsRepository.stats`` supplies the zero-filled ``by_kind`` breakdown
(backing ``/timeline/stats``), and ``TimelineOverviewRepository.overview`` supplies
each row's joined project context and project-scoped count block (backing
``/timeline/{entry_key}/overview``). All reads are fresh on every call — there is
no second index to maintain and removing the router leaves no collection behind.

``total`` counts every entry in the filtered scope before the ``limit`` page. An
optional ``project_id`` scope narrows rows, ``total`` and the breakdown together
(and an unknown project raises ``NotFoundError`` for the shared 404 envelope,
matching the feed); an optional ``kind`` narrows rows and ``total`` only, while
``by_kind`` still describes the whole project scope. Because every row comes from
the canonical feed, its overview always resolves, so no fallback counts are
needed. Validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.timeline import TimelineKind
from ..schemas.workspace_timeline import (
    WorkspaceTimelineBoard,
    WorkspaceTimelineRow,
)
from ..storage.base import DocumentStore
from .base import BaseRepository
from .timeline import TimelineRepository
from .timeline_overview import TimelineOverviewRepository
from .timeline_stats import TimelineStatsRepository

# The feed caps its HTTP page (Query le=100); the repository itself has no cap, so
# an effectively unlimited limit yields every entry before the router's page.
_ALL_ENTRIES = 10**9
# Row projections do not need the overview's sibling page; only identity and the
# whole-scope count block are surfaced by the board.
_NO_RECENTS = 0
_SEPARATOR = ":"


class WorkspaceTimelineRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        timeline: TimelineRepository,
        timeline_stats: TimelineStatsRepository,
        timeline_overview: TimelineOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.timeline = timeline
        self.timeline_stats = timeline_stats
        self.timeline_overview = timeline_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        kind: TimelineKind | None = None,
        limit: int = 50,
    ) -> WorkspaceTimelineBoard:
        """Build a fresh, per-entry snapshot page from authoritative data."""
        # Reuse the canonical feed derivation so rows/order/total cannot drift
        # from /timeline. Unbounded here; the router bounds `limit`.
        feed = self.timeline.timeline(
            kind=kind, project_id=project_id, limit=_ALL_ENTRIES
        )
        # Reuse the stats derivation so the breakdown agrees with /timeline/stats
        # for the same optional project scope (kind narrows rows only).
        stats = self.timeline_stats.stats(project_id=project_id)

        rows: list[WorkspaceTimelineRow] = []
        for item in feed.items[:limit]:
            # Every row comes from the same feed the overview reads, so this
            # always resolves; its project name/counts agree with the single-entry
            # view. The composite key disambiguates ids shared across kinds.
            key = f"{item.kind}{_SEPARATOR}{item.id}"
            overview = self.timeline_overview.overview(key, recent_limit=_NO_RECENTS)
            rows.append(
                WorkspaceTimelineRow(
                    kind=item.kind,
                    entry_id=item.id,
                    project_id=item.project_id,
                    project_name=overview.project_name,
                    occurred_at=item.occurred_at,
                    label=item.label,
                    detail=item.detail,
                    tone=item.tone,
                    counts=overview.counts,
                )
            )

        return WorkspaceTimelineBoard(
            entries=rows,
            total=feed.total,
            by_kind=stats.by_kind,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceTimelineRepository"]
