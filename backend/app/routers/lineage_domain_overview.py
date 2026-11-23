"""Authoritative lineage-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_lineage_domain_overview_repository
from ..repositories.lineage_domain_overview import LineageDomainOverviewRepository
from ..schemas.lineage_domain_overview import LineageDomainOverview

router = APIRouter(tags=["lineage", "overview"])


@router.get("/lineage/overview", response_model=LineageDomainOverview)
def lineage_domain_overview(
    overview: Annotated[
        LineageDomainOverviewRepository,
        Depends(get_lineage_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent relationships to include"),
    ] = 5,
) -> LineageDomainOverview:
    """Return a lineage dashboard snapshot from the authoritative stores.

    Whole-scope counts, breakdowns and recency agree with ``/lineage/stats``;
    ``recent_relationships`` is a bounded newest-first page from ``/lineage/feed``.
    An unknown project uses the shared 404 envelope; a malformed id or
    out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
