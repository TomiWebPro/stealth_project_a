"""Authoritative tag calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_tag_calendar_repository
from ..repositories.tag_calendar import TagCalendarRepository
from ..schemas.tag_calendar import TagCalendar

router = APIRouter(tags=["tags", "calendar"])


@router.get(
    "/tags/calendar",
    response_model=TagCalendar,
)
def tag_calendar(
    repo: Annotated[TagCalendarRepository, Depends(get_tag_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> TagCalendar:
    """Return a newest-first page of daily tag buckets.

    Only days with live tags are returned; ``total`` and ``total_tags`` count the
    whole filtered scope before the ``limit`` page. An optional ``project_id``
    (unknown → shared 404 ``project_not_found``) narrows the calendar, and an
    out-of-range ``limit`` or malformed id uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
