"""Authoritative activity-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_activity_domain_overview_repository
from ..repositories.activity_domain_overview import ActivityDomainOverviewRepository
from ..schemas.activity_domain_overview import ActivityDomainOverview

router = APIRouter(tags=["activity", "overview"])


@router.get("/activity/overview", response_model=ActivityDomainOverview)
def activity_domain_overview(
    overview: Annotated[
        ActivityDomainOverviewRepository,
        Depends(get_activity_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent events to include"),
    ] = 5,
) -> ActivityDomainOverview:
    """Return an activity dashboard snapshot from the authoritative stores.

    Whole-scope counts, breakdowns and recency agree with ``/activity/stats``;
    ``recent_events`` is a bounded newest-first page from ``/activity``. An unknown
    project uses the shared 404 envelope; a malformed id or out-of-range
    ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
