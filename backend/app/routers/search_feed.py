"""Authoritative search-index feed endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_search_feed_repository
from ..repositories.search_feed import SearchFeedRepository
from ..schemas.search import SearchResultKind
from ..schemas.search_feed import SearchFeed

router = APIRouter(tags=["search", "feed"])


@router.get("/search/feed", response_model=SearchFeed)
def get_search_feed(
    search_feed: Annotated[SearchFeedRepository, Depends(get_search_feed_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    kind: Annotated[
        SearchResultKind | None,
        Query(description="Restrict the feed to one document kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> SearchFeed:
    """Return searchable documents newest-first from the authoritative stores.

    Each item is projected from a project, live asset or conversation with a
    joined project display name. Soft-deleted assets are excluded, matching
    ``/search`` and ``/search/stats``. An unknown ``project_id`` uses the shared
    404 envelope; a malformed id, unknown ``kind`` or invalid ``limit`` uses the
    shared 422 envelope.
    """
    return search_feed.feed(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
