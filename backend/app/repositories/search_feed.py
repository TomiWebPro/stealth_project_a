"""Authoritative search-index feed repository.

The feed is derived fresh from the same authoritative project/asset/conversation
stores ``SearchRepository`` queries and ``SearchStatsRepository`` aggregates, so
it can never drift from either the ranked search results or the aggregate
snapshot. There is no persisted feed or second index; removing this router leaves
no collection behind.

Soft-deleted assets are excluded exactly as ``/search`` and ``/search/stats`` do.
Project display names are joined from the authoritative ``PROJECTS`` store with a
stable fallback for orphan assets/conversations. Ordering is by descending
``(updated_at, kind, id)`` so the newest document comes first and ties break
deterministically across the in-memory and SQLite adapters. ``total`` counts the
whole filtered feed before the ``limit`` page is applied. Optional ``project_id``
and ``kind`` filters narrow the same derivation; an unknown ``project_id`` is
validated first so it uses the shared 404 envelope, while bound validation happens
at the router (shared 422 envelope).

Mirrors ``frontend/src/types/searchFeed.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.conversation import Conversation
from ..schemas.search import SearchResultKind
from ..schemas.search_feed import SearchFeed, SearchFeedItem
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository

_UNKNOWN_PROJECT_NAME = "Unknown project"

# Stable tie-break order for documents that share an ``updated_at`` timestamp.
_KIND_ORDER: dict[SearchResultKind, int] = {
    "project": 0,
    "asset": 1,
    "conversation": 2,
}


class SearchFeedRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects

    def feed(
        self,
        *,
        project_id: UUID | None = None,
        kind: SearchResultKind | None = None,
        limit: int = 50,
    ) -> SearchFeed:
        """Build the newest-first searchable-document feed.

        An unknown ``project_id`` raises ``NotFoundError`` so the shared 404
        envelope is used (same behaviour as the other project-scoped routers).
        ``total`` counts every document in scope before the ``limit`` page is
        applied.
        """
        scoped_project = None
        if project_id is not None:
            scoped_project = self.projects.get_or_raise(project_id)

        project_names = {
            project.id: project.name
            for project in self._load_all(Collections.PROJECTS, Project)
        }
        project_documents = (
            [scoped_project]
            if scoped_project is not None
            else self._load_all(Collections.PROJECTS, Project)
        )
        asset_documents = (
            [
                asset
                for asset in self._load_all(Collections.ASSETS, Asset)
                if asset.status != "deleted"
                and (project_id is None or asset.project_id == project_id)
            ]
            if kind in (None, "asset")
            else []
        )
        conversation_documents = (
            [
                conversation
                for conversation in self._load_all(Collections.CONVERSATIONS, Conversation)
                if project_id is None or conversation.project_id == project_id
            ]
            if kind in (None, "conversation")
            else []
        )

        # (updated_at, kind order, id) gives a deterministic newest-first order
        # across both storage adapters; sorting ascending then reversing keeps the
        # primary recency key dominant while ties break consistently.
        rows: list[tuple[object, int, str, SearchFeedItem]] = []

        if kind in (None, "project"):
            for project in project_documents:
                rows.append(
                    (
                        project.updated_at,
                        _KIND_ORDER["project"],
                        str(project.id),
                        SearchFeedItem(
                            kind="project",
                            id=project.id,
                            title=project.name,
                            subtitle=project.description,
                            project_id=project.id,
                            project_name=project.name,
                            updated_at=project.updated_at,
                        ),
                    )
                )

        for asset in asset_documents:
            rows.append(
                (
                    asset.updated_at,
                    _KIND_ORDER["asset"],
                    str(asset.id),
                    SearchFeedItem(
                        kind="asset",
                        id=asset.id,
                        title=asset.name,
                        subtitle=asset.type,
                        project_id=asset.project_id,
                        project_name=project_names.get(asset.project_id, _UNKNOWN_PROJECT_NAME),
                        updated_at=asset.updated_at,
                    ),
                )
            )

        for conversation in conversation_documents:
            rows.append(
                (
                    conversation.updated_at,
                    _KIND_ORDER["conversation"],
                    str(conversation.id),
                    SearchFeedItem(
                        kind="conversation",
                        id=conversation.id,
                        title=conversation.title,
                        subtitle=None,
                        project_id=conversation.project_id,
                        project_name=project_names.get(
                            conversation.project_id, _UNKNOWN_PROJECT_NAME
                        ),
                        updated_at=conversation.updated_at,
                    ),
                )
            )

        rows.sort(key=lambda row: (row[0], row[1], row[2]))
        items = [row[3] for row in reversed(rows)]

        return SearchFeed(
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["SearchFeedRepository", "_KIND_ORDER", "_UNKNOWN_PROJECT_NAME"]
