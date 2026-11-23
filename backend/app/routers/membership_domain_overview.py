"""Authoritative membership-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_membership_domain_overview_repository
from ..repositories.membership_domain_overview import MembershipDomainOverviewRepository
from ..schemas.auth import MemberRole
from ..schemas.membership_domain_overview import MembershipDomainOverview

router = APIRouter(tags=["auth", "collaboration", "overview"])


@router.get("/memberships/overview", response_model=MembershipDomainOverview)
def membership_domain_overview(
    overview: Annotated[
        MembershipDomainOverviewRepository,
        Depends(get_membership_domain_overview_repository),
    ],
    org_id: Annotated[UUID | None, Query(description="Scope to one organization")] = None,
    role: Annotated[
        MemberRole | None, Query(description="Filter by canonical membership role")
    ] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent memberships to include"),
    ] = 5,
) -> MembershipDomainOverview:
    """Return a membership dashboard snapshot from the authoritative store.

    Whole-scope counts, the zero-filled role/per-organization breakdowns and
    recency agree with ``/memberships/stats``; ``recent_memberships`` is a bounded
    newest-first page from ``/memberships/feed``. Both ``org_id`` and ``role``
    narrow the whole snapshot; an unknown-but-valid org yields a zero-filled 200,
    while a malformed id, invalid role or out-of-range ``recent_limit`` uses the
    shared 422 validation envelope.
    """
    return overview.overview(org_id=org_id, role=role, recent_limit=recent_limit)


__all__ = ["router"]
