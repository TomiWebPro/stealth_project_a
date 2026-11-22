"""Authoritative orchestration-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_orchestration_overview_repository
from ..repositories.orchestration_overview import OrchestrationOverviewRepository
from ..schemas.orchestration_feed import OrchestrationFeedKind
from ..schemas.orchestration_overview import OrchestrationOverview

router = APIRouter(tags=["orchestration", "overview"])


@router.get("/orchestration/overview", response_model=OrchestrationOverview)
def orchestration_overview(
    overview: Annotated[
        OrchestrationOverviewRepository, Depends(get_orchestration_overview_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    kind: Annotated[
        OrchestrationFeedKind | None,
        Query(description="Narrow only the recent page to plans or runs"),
    ] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent plans/runs to include"),
    ] = 5,
) -> OrchestrationOverview:
    """Return an orchestration dashboard snapshot derived from the authoritative stores.

    Whole-scope counts, zero-filled stage/project breakdowns and plan/run recency
    agree with ``/orchestration/stats``; ``recent_items`` is a bounded newest-first
    page from ``/orchestration/feed``, optionally narrowed by ``kind``. An unknown
    ``project_id`` uses the shared 404 envelope; a malformed id, an invalid ``kind``
    or an out-of-range ``recent_limit`` uses the shared 422 validation envelope.
    """
    return overview.overview(project_id=project_id, kind=kind, recent_limit=recent_limit)


__all__ = ["router"]
