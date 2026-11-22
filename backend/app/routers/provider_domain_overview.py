"""Authoritative provider-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_provider_domain_overview_repository
from ..repositories.provider_domain_overview import ProviderDomainOverviewRepository
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.provider_domain_overview import ProviderDomainOverview

router = APIRouter(tags=["providers", "overview"])


@router.get("/providers/overview", response_model=ProviderDomainOverview)
def provider_domain_overview(
    overview: Annotated[
        ProviderDomainOverviewRepository,
        Depends(get_provider_domain_overview_repository),
    ],
    location: Annotated[
        ProviderLocation | None, Query(description="Scope to one runtime location")
    ] = None,
    status: Annotated[
        ProviderStatus | None, Query(description="Scope to one health status")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many providers to include in the page"),
    ] = 5,
) -> ProviderDomainOverview:
    """Return a provider-fleet dashboard snapshot from the authoritative store.

    Whole-scope counts and breakdowns agree with ``/providers/stats``;
    ``providers`` is a bounded deterministic page from ``/providers/feed``. Both
    ``location`` and ``status`` narrow the whole snapshot; invalid filters or an
    out-of-range ``limit`` use the shared 422 validation envelope.
    """
    return overview.overview(location=location, status=status, limit=limit)


__all__ = ["router"]
