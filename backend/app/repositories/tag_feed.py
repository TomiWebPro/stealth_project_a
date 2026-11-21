"""Authoritative tag feed repository.

The feed is derived fresh from the ``ASSETS`` collection — the same authoritative
store ``TagRepository`` facets, ``TagStatsRepository`` aggregates and
``TagOverviewRepository`` projects — so it can never drift from the other tag
views or from what actually exists. There is no second index and removing the
router leaves no collection behind.

Deleted assets are excluded and a tag repeated on one asset is counted once
(exact, case-sensitive matching), matching ``GET /tags``: each row's
``asset_count`` equals that tag's facet count. ``newest_asset_at`` is the latest
``created_at`` among the live assets carrying the tag. Ordering is by descending
``newest_asset_at`` with a case-insensitive tag tie-break (a second raw-tag
tie-break keeps case variants deterministic), so the wire shape is byte-for-byte
identical across the in-memory and SQLite stores. ``total`` counts the whole
filtered feed before the ``limit`` page. An unknown ``project_id`` raises
``NotFoundError`` for the shared 404 envelope; bounds are validated at the
router (shared 422 envelope).

Mirrors ``frontend/src/types/tagFeed.ts`` contracts.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.common import utcnow
from ..schemas.tag_feed import TagFeed, TagFeedItem
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository


class TagFeedRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects

    def feed(self, *, project_id: UUID | None = None, limit: int = 50) -> TagFeed:
        """Build the newest-first tag feed, optionally scoped to one project.

        ``total`` counts every tag in scope before the ``limit`` page is applied.
        ``items`` holds at most ``limit`` entries in descending recency order with
        a stable case-insensitive tag tie-break.
        """
        if project_id is not None:
            # Unknown-but-well-formed id uses the shared 404 envelope.
            self.projects.get_or_raise(project_id)

        asset_counts: dict[str, int] = {}
        project_sets: dict[str, set[UUID]] = {}
        newest: dict[str, datetime] = {}

        for asset in self._load_all(Collections.ASSETS, Asset):
            if asset.status == "deleted":
                continue
            if project_id is not None and asset.project_id != project_id:
                continue
            # A repeated tag on one asset counts once, matching GET /tags.
            tags = {tag for tag in asset.tags if tag}
            if not tags:
                continue
            for tag in tags:
                asset_counts[tag] = asset_counts.get(tag, 0) + 1
                project_sets.setdefault(tag, set()).add(asset.project_id)
                if tag not in newest or asset.created_at > newest[tag]:
                    newest[tag] = asset.created_at

        items = [
            TagFeedItem(
                tag=tag,
                asset_count=asset_counts[tag],
                project_count=len(project_sets[tag]),
                newest_asset_at=newest[tag],
            )
            for tag in asset_counts
        ]

        # Stable two-pass sort: first the ascending tag tie-break, then the
        # primary descending-recency key (stability preserves the tie-break for
        # tags whose newest asset shares a timestamp).
        items.sort(key=lambda item: (item.tag.casefold(), item.tag))
        items.sort(key=lambda item: item.newest_asset_at, reverse=True)

        return TagFeed(
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["TagFeedRepository"]
