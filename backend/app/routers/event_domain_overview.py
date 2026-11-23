"""Authoritative event-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_event_domain_overview_repository
from ..repositories.event_domain_overview import EventDomainOverviewRepository
from ..schemas.event_domain_overview import EventDomainOverview

router = APIRouter(tags=["events", "overview"])


@router.get("/events/overview", response_model=EventDomainOverview)
def event_domain_overview(
    overview: Annotated[
        EventDomainOverviewRepository,
        Depends(get_event_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent events to include"),
    ] = 5,
) -> EventDomainOverview:
    """Return a job-event dashboard snapshot from the authoritative store.

    Whole-scope counts, breakdowns and recency agree with ``/events/stats``;
    ``recent_events`` is a bounded newest-first page from ``/events/feed``.
    An unknown project uses the shared 404 envelope; a malformed id or
    out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
