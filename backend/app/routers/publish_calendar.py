"""Authoritative publish calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_publish_calendar_repository
from ..repositories.publish_calendar import PublishCalendarRepository
from ..schemas.publish_calendar import PublishCalendar

router = APIRouter(tags=["publishes", "calendar"])


@router.get(
    "/publishes/calendar",
    response_model=PublishCalendar,
)
def publish_calendar(
    repo: Annotated[PublishCalendarRepository, Depends(get_publish_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> PublishCalendar:
    """Return a newest-first page of daily publish buckets.

    Only days with published assets are returned; ``total`` and ``total_published``
    count the whole filtered scope before the ``limit`` page. An optional
    ``project_id`` scope (unknown → shared 404 ``project_not_found``) narrows the
    calendar, and an out-of-range ``limit`` uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
