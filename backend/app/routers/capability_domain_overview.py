"""Authoritative capability-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_capability_domain_overview_repository
from ..repositories.capability_domain_overview import CapabilityDomainOverviewRepository
from ..schemas.capability_domain_overview import CapabilityDomainOverview
from ..schemas.provider import ProviderLocation, ProviderStatus

router = APIRouter(tags=["capabilities", "overview"])


@router.get("/capabilities/overview", response_model=CapabilityDomainOverview)
def capability_domain_overview(
    overview: Annotated[
        CapabilityDomainOverviewRepository,
        Depends(get_capability_domain_overview_repository),
    ],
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
        Query(ge=1, le=50, description="How many capabilities to include in the page"),
    ] = 5,
) -> CapabilityDomainOverview:
    """Return a capability dashboard snapshot from the authoritative stores.

    Whole-scope counts and the health/location breakdowns agree with
    ``/capabilities/stats``; ``capabilities`` is a bounded ascending-operation-id
    page from ``/capabilities/feed``. Both ``location``/``status`` filters narrow
    the whole snapshot identically; invalid filters or ``limit`` use the shared
    422 envelope.
    """
    return overview.overview(location=location, status=status, limit=limit)


__all__ = ["router"]
