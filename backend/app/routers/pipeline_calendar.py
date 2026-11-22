"""Authoritative production-pipeline calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_pipeline_calendar_repository
from ..repositories.pipeline_calendar import PipelineCalendarRepository
from ..schemas.pipeline_calendar import PipelineCalendar
from ..schemas.pipeline_stats import PipelineKind

router = APIRouter(tags=["pipelines", "calendar"])


@router.get("/pipelines/calendar", response_model=PipelineCalendar)
def get_pipeline_calendar(
    repo: Annotated[PipelineCalendarRepository, Depends(get_pipeline_calendar_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    kind: Annotated[
        PipelineKind | None,
        Query(description="Filter to one pipeline chain kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> PipelineCalendar:
    """Return a newest-first page of daily pipeline-chain buckets.

    Only days with chains are returned; ``total`` and ``total_chains`` count the
    whole filtered scope before the ``limit`` page. An unknown ``project_id``
    raises the shared 404 envelope; an invalid filter or ``limit`` uses the
    shared 422 envelope.
    """
    return repo.calendar(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
