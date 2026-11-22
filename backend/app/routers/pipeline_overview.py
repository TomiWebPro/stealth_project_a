"""Authoritative pipeline-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_pipeline_overview_repository
from ..repositories.pipeline_overview import PipelineOverviewRepository
from ..schemas.pipeline_overview import PipelineOverview

router = APIRouter(tags=["pipelines", "overview"])


@router.get("/pipelines/overview", response_model=PipelineOverview)
def pipeline_overview(
    overview: Annotated[
        PipelineOverviewRepository, Depends(get_pipeline_overview_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent chains to include"),
    ] = 5,
) -> PipelineOverview:
    """Return a pipeline dashboard snapshot derived from the authoritative chains.

    Whole-scope counts, zero-filled per-kind/per-project breakdowns and the
    newest-chain recency agree with ``/pipelines/stats``; ``recent_chains`` is a
    bounded newest-first page from ``/pipelines/feed``. An unknown ``project_id``
    uses the shared 404 envelope; a malformed id or an out-of-range
    ``recent_limit`` uses the shared 422 validation envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
