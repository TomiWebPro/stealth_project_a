"""Authoritative orchestration calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_orchestration_calendar_repository
from ..repositories.orchestration_calendar import OrchestrationCalendarRepository
from ..schemas.orchestration_calendar import OrchestrationCalendar
from ..schemas.orchestration_feed import OrchestrationFeedKind

router = APIRouter(tags=["orchestration", "calendar"])


@router.get(
    "/orchestration/calendar",
    response_model=OrchestrationCalendar,
)
def get_orchestration_calendar(
    repo: Annotated[
        OrchestrationCalendarRepository, Depends(get_orchestration_calendar_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    kind: Annotated[
        OrchestrationFeedKind | None,
        Query(description="Filter to one orchestration record kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> OrchestrationCalendar:
    """Return a newest-first page of daily plan/run buckets.

    Only days with orchestration activity are returned; ``total`` and
    ``total_items`` count the whole filtered scope before the ``limit`` page.
    Runs whose plan is missing are excluded, matching the feed. An optional
    ``project_id`` scope uses the shared 404 ``project_not_found`` envelope for
    an unknown project; a malformed id, invalid ``kind`` or out-of-range
    ``limit`` uses the shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
