"""Authoritative asset-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_asset_domain_overview_repository
from ..repositories.asset_domain_overview import AssetDomainOverviewRepository
from ..schemas.asset_domain_overview import AssetDomainOverview

router = APIRouter(tags=["assets", "overview"])


@router.get("/assets/overview", response_model=AssetDomainOverview)
def asset_domain_overview(
    overview: Annotated[
        AssetDomainOverviewRepository, Depends(get_asset_domain_overview_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent assets to include"),
    ] = 5,
) -> AssetDomainOverview:
    """Return an asset inventory dashboard snapshot from the authoritative store.

    Whole-scope counts, zero-filled type/status breakdowns and newest-asset recency
    agree with ``/assets/stats``; ``recent_assets`` is a bounded newest-first page
    from ``/assets/feed``. An unknown ``project_id`` uses the shared 404 envelope;
    a malformed id or an out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
