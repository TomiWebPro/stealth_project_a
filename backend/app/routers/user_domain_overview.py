"""Authoritative user-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_user_domain_overview_repository
from ..repositories.user_domain_overview import UserDomainOverviewRepository
from ..schemas.user_domain_overview import UserDomainOverview

router = APIRouter(tags=["users", "overview"])


@router.get("/users/overview", response_model=UserDomainOverview)
def user_domain_overview(
    overview: Annotated[
        UserDomainOverviewRepository,
        Depends(get_user_domain_overview_repository),
    ],
    org_id: Annotated[
        UUID | None,
        Query(description="Scope membership breakdowns and joined counts to one organization"),
    ] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent accounts to include"),
    ] = 5,
) -> UserDomainOverview:
    """Return a user/community dashboard snapshot from the authoritative store.

    Whole-scope counts, the role/per-organization breakdowns and recency agree
    with ``/users/stats``; ``recent_users`` is a bounded newest-first page from
    ``/users/feed``. An unknown-but-valid ``org_id`` yields global user totals
    with zero-filled memberships; a malformed id or an out-of-range
    ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(org_id=org_id, recent_limit=recent_limit)


__all__ = ["router"]
