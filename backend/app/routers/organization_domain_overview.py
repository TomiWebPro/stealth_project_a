"""Authoritative organization-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_organization_domain_overview_repository
from ..repositories.organization_domain_overview import OrganizationDomainOverviewRepository
from ..schemas.organization_domain_overview import OrganizationDomainOverview

router = APIRouter(tags=["organizations", "overview"])


@router.get("/orgs/overview", response_model=OrganizationDomainOverview)
@router.get(
    "/organizations/overview", response_model=OrganizationDomainOverview, include_in_schema=False
)
def organization_domain_overview(
    overview: Annotated[
        OrganizationDomainOverviewRepository,
        Depends(get_organization_domain_overview_repository),
    ],
    org_id: Annotated[UUID | None, Query(description="Scope to one organization")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent organizations to include"),
    ] = 5,
) -> OrganizationDomainOverview:
    """Return an organization dashboard snapshot from the authoritative stores.

    Whole-scope counts, the role/per-organization breakdowns and recency agree
    with ``/orgs/stats``; ``recent_organizations`` is a bounded newest-first page
    from ``/orgs/feed``. An unknown-but-valid ``org_id`` yields a zero-filled 200;
    a malformed id or an out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(org_id=org_id, recent_limit=recent_limit)


__all__ = ["router"]
