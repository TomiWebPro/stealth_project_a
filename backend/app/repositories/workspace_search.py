"""Authoritative workspace search-board repository.

The board reuses the canonical search derivations so it cannot drift:
``SearchFeedRepository.feed`` supplies the rows and their newest-first
``(updated_at, kind, id)`` order (backing ``/search/feed``),
``SearchStatsRepository.stats`` supplies the zero-filled ``by_kind`` breakdown
(backing ``/search/stats``), and ``SearchOverviewRepository.overview`` supplies
each row's project-scoped count block (backing
``/search/{kind}/{document_id}/overview``). All reads are fresh on every call —
there is no second index to maintain and removing the router leaves no
collection behind.

``total`` counts every document in the filtered scope before the ``limit``
page. An optional ``project_id`` scope narrows rows, ``total`` and the
breakdown together (and an unknown project raises ``NotFoundError`` for the
shared 404 envelope, matching the feed); an optional ``kind`` narrows rows and
``total`` only, while ``by_kind`` still describes the whole project scope.
Because every row comes from the canonical feed, its overview always resolves,
so no fallback counts are needed. Validation happens at the router (shared 422
envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.search import SearchResultKind
from ..schemas.workspace_search import WorkspaceSearchBoard, WorkspaceSearchRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .search_feed import SearchFeedRepository
from .search_overview import SearchOverviewRepository
from .search_stats import SearchStatsRepository

# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every document before the router's page.
_ALL_DOCUMENTS = 10**9
# Row projections do not need the overview's sibling page; only identity and the
# whole-scope count block are surfaced by the board.
_NO_RECENTS = 0


class WorkspaceSearchRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        search_feed: SearchFeedRepository,
        search_stats: SearchStatsRepository,
        search_overview: SearchOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.search_feed = search_feed
        self.search_stats = search_stats
        self.search_overview = search_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        kind: SearchResultKind | None = None,
        limit: int = 20,
    ) -> WorkspaceSearchBoard:
        """Build a fresh, per-document snapshot page from authoritative data."""
        # Reuse the canonical feed derivation so rows/order/total cannot drift
        # from /search/feed. Unbounded here; the router bounds `limit`.
        feed = self.search_feed.feed(
            project_id=project_id, kind=kind, limit=_ALL_DOCUMENTS
        )
        # Reuse the stats derivation so the breakdown agrees with /search/stats
        # for the same optional project scope (kind narrows rows only).
        stats = self.search_stats.stats(project_id=project_id)

        rows: list[WorkspaceSearchRow] = []
        for item in feed.items[:limit]:
            # Every row comes from the same feed the overview reads, so this
            # always resolves; its counts agree with the single-document view.
            counts = self.search_overview.overview(
                item.kind, item.id, recent_limit=_NO_RECENTS
            ).counts
            rows.append(
                WorkspaceSearchRow(
                    kind=item.kind,
                    id=item.id,
                    title=item.title,
                    subtitle=item.subtitle,
                    project_id=item.project_id,
                    project_name=item.project_name,
                    updated_at=item.updated_at,
                    counts=counts,
                )
            )

        return WorkspaceSearchBoard(
            documents=rows,
            total=feed.total,
            by_kind=stats.by_kind,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceSearchRepository"]
