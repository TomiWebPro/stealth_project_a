"""Authoritative version-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_version_domain_overview_repository
from ..repositories.version_domain_overview import VersionDomainOverviewRepository
from ..schemas.version_domain_overview import VersionDomainOverview

router = APIRouter(tags=["versions", "overview"])


@router.get("/versions/overview", response_model=VersionDomainOverview)
def version_domain_overview(
    overview: Annotated[
        VersionDomainOverviewRepository,
        Depends(get_version_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent version records to include"),
    ] = 5,
) -> VersionDomainOverview:
    """Return a version dashboard snapshot from the authoritative stores.

    Whole-scope counts, the by-version/per-project breakdowns and recency agree
    with ``/versions/stats``; ``recent_versions`` is a bounded newest-first page
    from ``/versions/feed``. An unknown project uses the shared 404 envelope;
    a malformed id or out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
