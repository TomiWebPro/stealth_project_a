"""Authoritative user/account feed endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_user_feed_repository
from ..repositories.user_feed import UserFeedRepository
from ..schemas.user_feed import UserFeed

router = APIRouter(tags=["auth", "collaboration", "feed"])


@router.get("/users/feed", response_model=UserFeed)
def get_user_feed(
    user_feed: Annotated[UserFeedRepository, Depends(get_user_feed_repository)],
    org_id: Annotated[UUID | None, Query(description="Scope membership counts to one organization")] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> UserFeed:
    """Return registered accounts newest-first from the authoritative store.

    Each item is projected from a ``USERS`` record with a membership-activity
    count joined from the authoritative membership store. An ``org_id`` scope
    narrows only that count; the account list and ``total`` stay global (matching
    ``GET /users/stats?org_id=``). An invalid ``limit`` or malformed ``org_id``
    uses the shared 422 envelope.
    """
    return user_feed.feed(org_id=org_id, limit=limit)


__all__ = ["router"]
