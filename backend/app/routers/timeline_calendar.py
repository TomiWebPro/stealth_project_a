"""Authoritative timeline activity calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_timeline_calendar_repository
from ..repositories.timeline_calendar import TimelineCalendarRepository
from ..schemas.timeline_calendar import TimelineCalendar

router = APIRouter(tags=["timeline", "calendar"])


@router.get(
    "/timeline/calendar",
    response_model=TimelineCalendar,
)
def timeline_calendar(
    repo: Annotated[TimelineCalendarRepository, Depends(get_timeline_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> TimelineCalendar:
    """Return a newest-first page of daily timeline activity buckets.

    Only days with activity are returned; ``total`` and ``total_entries`` count
    the whole filtered scope before the ``limit`` page. An optional
    ``project_id`` scopes the calendar (unknown → shared 404
    ``project_not_found``; malformed → shared 422 ``validation_error``), and an
    out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
