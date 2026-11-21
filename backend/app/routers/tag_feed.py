"""Authoritative tag feed endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_tag_feed_repository
from ..repositories.tag_feed import TagFeedRepository
from ..schemas.tag_feed import TagFeed

router = APIRouter(tags=["tags", "feed"])


@router.get("/tags/feed", response_model=TagFeed)
def tag_feed(
    feed: Annotated[TagFeedRepository, Depends(get_tag_feed_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> TagFeed:
    """Return distinct asset tags in newest-first, deterministic order.

    A bounded projection of the authoritative asset store: each row carries the
    tag, the number of distinct live assets and projects carrying it, and the
    recency of the newest such asset. ``total`` counts all tags in scope before
    the ``limit`` page. An unknown ``project_id`` raises the shared 404 envelope;
    a malformed id or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return feed.feed(project_id=project_id, limit=limit)


__all__ = ["router"]
