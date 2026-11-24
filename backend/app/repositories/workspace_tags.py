"""Authoritative workspace tag-board repository.

The board reuses the canonical tag derivations so it cannot drift:
``TagOverviewRepository.overview`` supplies each row's count block, and rows are
paged from the same authoritative tag feed ``TagFeedRepository.feed`` (backing
``/tags/feed``) that orders tags deterministically by descending recency with a
case-insensitive tie-break. The zero-filled ``by_project`` breakdown is taken
verbatim from ``TagStatsRepository.stats`` (backing ``/tags/stats``) so the board
agrees with that snapshot for the same optional scope. All reads are fresh on
every call — there is no second index to maintain and removing the router leaves
no collection behind.

``total`` counts every tag before the ``limit`` page. The optional
``project_id`` narrows only ``by_project`` (the same precedent as ``org_id``
narrowing only ``by_role`` on the user board); the tag list, each row's counts
and ``total`` stay unfiltered so they always agree with ``/tags/feed`` and
``/tags/{tag}/overview``. Filter and ``limit`` validation happens at the router
(shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_tags import WorkspaceTagBoard, WorkspaceTagRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .tag_feed import TagFeedRepository
from .tag_overview import TagOverviewRepository
from .tag_stats import TagStatsRepository

# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every tag.
_ALL_TAGS = 10**9


class WorkspaceTagsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        tag_feed: TagFeedRepository,
        tag_overview: TagOverviewRepository,
        tag_stats: TagStatsRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.tag_feed = tag_feed
        self.tag_overview = tag_overview
        self.tag_stats = tag_stats

    def board(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceTagBoard:
        """Build a fresh, per-tag snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /tags/feed. Unbounded here: rows must agree with the unfiltered
        # /tags/{tag}/overview. The router bounds `limit`; project_id narrows
        # only the breakdown below.
        feed = self.tag_feed.feed(limit=_ALL_TAGS)
        # Reuse the canonical stats derivation so the (scoped) breakdown is
        # byte-for-byte the wire shape /tags/stats emits.
        stats = self.tag_stats.stats(project_id=project_id)

        rows: list[WorkspaceTagRow] = []
        for item in feed.items[:limit]:
            # Feed items come from live assets, so the overview is always
            # resolvable here. Reuse it verbatim for counts so each row agrees
            # with GET /tags/{tag}/overview.
            overview = self.tag_overview.overview(item.tag)
            rows.append(
                WorkspaceTagRow(
                    tag=item.tag,
                    asset_count=item.asset_count,
                    project_count=item.project_count,
                    newest_asset_at=item.newest_asset_at,
                    counts=overview.counts,
                )
            )

        return WorkspaceTagBoard(
            tags=rows,
            total=feed.total,
            by_project=stats.by_project,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceTagsRepository"]
