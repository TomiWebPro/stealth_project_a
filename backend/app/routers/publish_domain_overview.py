"""Authoritative publish-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_publish_domain_overview_repository
from ..repositories.publish_domain_overview import PublishDomainOverviewRepository
from ..schemas.publish_domain_overview import PublishDomainOverview

router = APIRouter(tags=["publishes", "overview"])


@router.get("/publishes/overview", response_model=PublishDomainOverview)
def publish_domain_overview(
    overview: Annotated[
        PublishDomainOverviewRepository,
        Depends(get_publish_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent publications to include"),
    ] = 5,
) -> PublishDomainOverview:
    """Return a publishing dashboard snapshot from the authoritative stores.

    Whole-scope counts, the by-version/per-project breakdowns and recency agree
    with ``/publishes/stats``; ``recent_publishes`` is a bounded newest-first
    page from ``/publishes``. An unknown project uses the shared 404 envelope;
    a malformed id or out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
