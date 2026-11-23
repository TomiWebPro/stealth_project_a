"""Authoritative search-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_search_domain_overview_repository
from ..repositories.search_domain_overview import SearchDomainOverviewRepository
from ..schemas.search_domain_overview import SearchDomainOverview

router = APIRouter(tags=["search", "overview"])


@router.get("/search/overview", response_model=SearchDomainOverview)
def search_domain_overview(
    overview: Annotated[
        SearchDomainOverviewRepository,
        Depends(get_search_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent documents to include"),
    ] = 5,
) -> SearchDomainOverview:
    """Return a search dashboard snapshot from the authoritative stores.

    Whole-scope count, breakdown and recency agree with ``/search/stats``;
    ``recent_documents`` is a bounded newest-first page from ``/search/feed``.
    An unknown project uses the shared 404 envelope; a malformed id or
    out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
