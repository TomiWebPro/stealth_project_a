"""Authoritative membership feed endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_membership_feed_repository
from ..repositories.membership_feed import MembershipFeedRepository
from ..schemas.auth import MemberRole
from ..schemas.membership_feed import MembershipFeed

router = APIRouter(tags=["auth", "collaboration", "feed"])


@router.get("/memberships/feed", response_model=MembershipFeed)
def membership_feed(
    feed: Annotated[MembershipFeedRepository, Depends(get_membership_feed_repository)],
    org_id: Annotated[UUID | None, Query(description="Scope to one organization")] = None,
    role: Annotated[
        MemberRole | None, Query(description="Filter by canonical membership role")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> MembershipFeed:
    """Return org memberships newest-first from the authoritative store.

    Each row is projected from a ``MEMBERS`` record with joined organization
    identity. ``total`` counts all memberships in scope before the ``limit`` page.
    An unknown-but-valid ``org_id`` yields an empty page; a malformed id, invalid
    ``role`` or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return feed.feed(org_id=org_id, role=role, limit=limit)


__all__ = ["router"]
