"""Authoritative workspace collaboration-board repository.

The board reuses the canonical collaboration derivations so it cannot drift:
``CollaborationFeedRepository.feed`` supplies the rows and their newest-first
``(occurred_at, signal_id, signal, project_id)`` order (backing
``/collaboration/feed``), ``CollaborationStatsRepository.stats`` supplies the
zero-filled ``by_state`` breakdown (backing ``/collaboration/stats``), and
``CollaborationOverviewRepository.overview`` supplies each row's project-scoped
count block (backing ``/collaboration/{signal_key}/overview``). All reads are
fresh on every call — there is no second index to maintain and removing the
router leaves no collection behind.

``total`` counts every signal in the filtered scope before the ``limit`` page.
An optional ``project_id`` scope narrows rows, ``total`` and the breakdown
together (and an unknown project raises ``NotFoundError`` for the shared 404
envelope, matching the feed); an optional ``signal`` narrows rows and ``total``
only, while ``by_state`` still describes the whole project scope. Because every
row comes from the canonical feed, its overview always resolves, so no fallback
counts are needed. Validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.collaboration_feed import CollaborationSignal
from ..schemas.common import utcnow
from ..schemas.workspace_collaboration import (
    WorkspaceCollaborationBoard,
    WorkspaceCollaborationRow,
)
from ..storage.base import DocumentStore
from .base import BaseRepository
from .collaboration_feed import CollaborationFeedRepository
from .collaboration_overview import CollaborationOverviewRepository
from .collaboration_stats import CollaborationStatsRepository

# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every signal before the router's page.
_ALL_SIGNALS = 10**9
# Row projections do not need the overview's sibling page; only identity and the
# whole-scope count block are surfaced by the board.
_NO_RECENTS = 0
_SEPARATOR = ":"


class WorkspaceCollaborationRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        collaboration_feed: CollaborationFeedRepository,
        collaboration_stats: CollaborationStatsRepository,
        collaboration_overview: CollaborationOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.collaboration_feed = collaboration_feed
        self.collaboration_stats = collaboration_stats
        self.collaboration_overview = collaboration_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        signal: CollaborationSignal | None = None,
        limit: int = 20,
    ) -> WorkspaceCollaborationBoard:
        """Build a fresh, per-signal snapshot page from authoritative data."""
        # Reuse the canonical feed derivation so rows/order/total cannot drift
        # from /collaboration/feed. Unbounded here; the router bounds `limit`.
        feed = self.collaboration_feed.feed(
            project_id=project_id, signal=signal, limit=_ALL_SIGNALS
        )
        # Reuse the stats derivation so the breakdown agrees with
        # /collaboration/stats for the same optional project scope (signal
        # narrows rows only).
        stats = self.collaboration_stats.stats(project_id=project_id)

        rows: list[WorkspaceCollaborationRow] = []
        for item in feed.items[:limit]:
            # Every row comes from the same feed the overview reads, so this
            # always resolves; its counts agree with the single-signal view.
            key = f"{item.signal}{_SEPARATOR}{item.project_id}{_SEPARATOR}{item.signal_id}"
            counts = self.collaboration_overview.overview(
                key, recent_limit=_NO_RECENTS
            ).counts
            rows.append(
                WorkspaceCollaborationRow(
                    signal_id=item.signal_id,
                    signal=item.signal,
                    project_id=item.project_id,
                    project_name=item.project_name,
                    actor_id=item.actor_id,
                    state=item.state,
                    body=item.body,
                    asset_id=item.asset_id,
                    occurred_at=item.occurred_at,
                    counts=counts,
                )
            )

        return WorkspaceCollaborationBoard(
            signals=rows,
            total=feed.total,
            by_state=stats.by_state,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceCollaborationRepository"]
