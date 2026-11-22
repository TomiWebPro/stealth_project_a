"""Authoritative lineage calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_lineage_calendar_repository
from ..repositories.lineage_calendar import LineageCalendarRepository
from ..schemas.lineage_calendar import LineageCalendar

router = APIRouter(tags=["assets", "calendar"])


@router.get(
    "/lineage/calendar",
    response_model=LineageCalendar,
)
def get_lineage_calendar(
    repo: Annotated[LineageCalendarRepository, Depends(get_lineage_calendar_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> LineageCalendar:
    """Return a newest-first page of daily typed-relationship buckets.

    Only days with relationships are returned; ``total`` and
    ``total_relationships`` count the whole filtered scope before the ``limit``
    page. An optional ``project_id`` scope uses the shared 404
    ``project_not_found`` envelope for an unknown project, and an out-of-range
    ``limit`` or malformed id uses the shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
