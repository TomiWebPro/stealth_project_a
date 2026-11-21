"""Authoritative version calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_version_calendar_repository
from ..repositories.version_calendar import VersionCalendarRepository
from ..schemas.version_calendar import VersionCalendar

router = APIRouter(tags=["versions", "calendar"])


@router.get(
    "/versions/calendar",
    response_model=VersionCalendar,
)
def version_calendar(
    repo: Annotated[VersionCalendarRepository, Depends(get_version_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> VersionCalendar:
    """Return a newest-first page of daily version buckets.

    Only days with version records are returned; ``total`` and ``total_versions``
    count the whole filtered scope before the ``limit`` page. An optional
    ``project_id`` scope (unknown → shared 404 ``project_not_found``) narrows the
    calendar, and an out-of-range ``limit`` uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
