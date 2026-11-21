"""Authoritative activity calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_activity_calendar_repository
from ..repositories.activity_calendar import ActivityCalendarRepository
from ..schemas.activity_calendar import ActivityCalendar

router = APIRouter(tags=["activity", "calendar"])


@router.get(
    "/activity/calendar",
    response_model=ActivityCalendar,
)
def activity_calendar(
    repo: Annotated[ActivityCalendarRepository, Depends(get_activity_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> ActivityCalendar:
    """Return a newest-first page of daily activity buckets.

    Only days with activity are returned; ``total`` and ``total_events`` count
    the whole filtered scope before the ``limit`` page. An optional
    ``project_id`` scopes the calendar (unknown → shared 404
    ``project_not_found``; malformed → shared 422 ``validation_error``), and an
    out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
