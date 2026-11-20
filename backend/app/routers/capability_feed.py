"""Authoritative capability feed endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_capability_feed_repository
from ..repositories.capability_feed import CapabilityFeedRepository
from ..schemas.capability_feed import CapabilityFeed
from ..schemas.provider import ProviderLocation, ProviderStatus

router = APIRouter(tags=["capabilities", "feed"])


@router.get("/capabilities/feed", response_model=CapabilityFeed)
def get_capability_feed(
    capability_feed: Annotated[CapabilityFeedRepository, Depends(get_capability_feed_repository)],
    location: Annotated[
        ProviderLocation | None,
        Query(description="Filter to capabilities advertised by providers at one location"),
    ] = None,
    status: Annotated[
        ProviderStatus | None,
        Query(description="Filter to capabilities advertised by providers in one health state"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> CapabilityFeed:
    """Return capabilities from authoritative stores in deterministic order.

    A bounded projection of the catalog/provider-advertisement union with each
    capability's catalog binding, advertising providers and health coverage.
    ``location``/``status`` narrow the contributing provider advertisements;
    ``total`` counts all capabilities in scope before the ``limit`` page. Invalid
    filters or ``limit`` use the shared 422 envelope.
    """
    return capability_feed.feed(location=location, status=status, limit=limit)


__all__ = ["router"]
