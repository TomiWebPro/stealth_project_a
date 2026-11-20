"""Authoritative single searchable-document overview repository.

The snapshot is derived fresh from the same feed derivation as
``SearchFeedRepository.feed`` (which backs ``GET /search/feed`` and shares its
document set with ``/search`` and ``/search/stats``) on every call: there is no
second index to drift and removing the router leaves no collection behind. The
document is found by its ``(kind, id)`` pair; its project-scoped ``by_kind``
buckets and totals use the exact canonical derivation as ``/search/stats``, and
its sibling page reuses the canonical ``SearchFeedItem`` wire shape, so the views
cannot disagree. Soft-deleted assets are excluded exactly as the feed does, so a
deleted asset resolves to the shared 404 envelope.

A document absent from the feed raises ``NotFoundError`` for the shared 404
``search_document_not_found`` envelope. Bound validation happens at the router
(shared 422 envelope), as does ``kind``/``id`` path validation.

Mirrors ``frontend/src/types/searchOverview.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..errors import NotFoundError
from ..schemas.common import utcnow
from ..schemas.search import SearchResultKind
from ..schemas.search_feed import SearchFeedItem
from ..schemas.search_overview import SearchOverview, SearchOverviewCounts
from ..schemas.search_stats import SearchKindCount
from ..storage.base import DocumentStore
from .base import BaseRepository
from .search_feed import SearchFeedRepository, _KIND_ORDER

_KINDS = tuple(get_args(SearchResultKind))
# The feed caps its HTTP page at 200; the repository itself has no cap, so an
# effectively unlimited limit yields every derived document.
_ALL_DOCUMENTS = 10**9


class SearchOverviewRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        search_feed: SearchFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.search_feed = search_feed

    def overview(
        self,
        kind: SearchResultKind,
        document_id: UUID,
        *,
        recent_limit: int = 5,
    ) -> SearchOverview:
        """Build a fresh snapshot for one searchable document."""
        # Reuse the canonical feed derivation so this view cannot drift from
        # /search/feed, /search/stats and /search (no second index to maintain).
        items = self.search_feed.feed(limit=_ALL_DOCUMENTS).items
        match = next(
            (item for item in items if item.kind == kind and item.id == document_id),
            None,
        )
        if match is None:
            raise NotFoundError("search document", str(document_id), code="search_document_not_found")

        scope_id = match.project_id
        scoped = (
            [item for item in items if item.project_id == scope_id]
            if scope_id is not None
            else []
        )

        counts_by_kind: Counter[str] = Counter(item.kind for item in scoped)
        by_kind = [
            SearchKindCount(kind=candidate, count=counts_by_kind.get(candidate, 0))
            for candidate in _KINDS
        ]
        counts = SearchOverviewCounts(
            project_documents=len(scoped),
            workspace_documents=len(items),
            by_kind=by_kind,
        )

        siblings: list[SearchFeedItem] = sorted(
            scoped,
            key=lambda item: (
                item.updated_at,
                _KIND_ORDER[item.kind],
                str(item.id),
            ),
            reverse=True,
        )

        return SearchOverview(
            kind=match.kind,
            id=match.id,
            title=match.title,
            subtitle=match.subtitle,
            project_id=match.project_id,
            project_name=match.project_name,
            updated_at=match.updated_at,
            counts=counts,
            recent_documents=siblings[:recent_limit],
            generated_at=self.clock(),
        )


__all__ = ["SearchOverviewRepository"]
