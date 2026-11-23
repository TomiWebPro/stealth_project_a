"""Authoritative timeline-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_timeline_domain_overview_repository
from ..repositories.timeline_domain_overview import TimelineDomainOverviewRepository
from ..schemas.timeline import TimelineKind
from ..schemas.timeline_domain_overview import TimelineDomainOverview

router = APIRouter(tags=["timeline", "overview"])


@router.get("/timeline/overview", response_model=TimelineDomainOverview)
def timeline_domain_overview(
    overview: Annotated[
        TimelineDomainOverviewRepository,
        Depends(get_timeline_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    kind: Annotated[
        TimelineKind | None,
        Query(description="Restrict the recent page to one canonical domain kind"),
    ] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent entries to include"),
    ] = 5,
) -> TimelineDomainOverview:
    """Return a timeline dashboard snapshot from the authoritative stores.

    Whole-scope counts, the zero-filled kind/project breakdowns and recency agree
    with ``/timeline/stats``; ``recent_entries`` is a bounded newest-first page
    from ``/timeline``. ``project_id`` narrows the whole snapshot, while ``kind``
    narrows only the recent page. An unknown project uses the shared 404 envelope;
    a malformed id, invalid kind or out-of-range ``recent_limit`` uses the shared
    422 validation envelope.
    """
    return overview.overview(project_id=project_id, kind=kind, recent_limit=recent_limit)


__all__ = ["router"]
