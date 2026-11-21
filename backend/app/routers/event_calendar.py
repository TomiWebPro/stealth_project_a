"""Authoritative job event calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_event_calendar_repository
from ..repositories.event_calendar import EventCalendarRepository
from ..schemas.event_calendar import EventCalendar
from ..schemas.operation import JobEventType

router = APIRouter(tags=["jobs", "calendar"])


@router.get("/events/calendar", response_model=EventCalendar)
def event_calendar(
    repo: Annotated[EventCalendarRepository, Depends(get_event_calendar_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    type: Annotated[
        JobEventType | None, Query(description="Filter by job event type")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> EventCalendar:
    """Return a newest-first page of daily job-event buckets.

    Only days with events are returned; ``total`` and ``total_events`` count the
    whole filtered scope before the ``limit`` page. Events are bucketed by their
    UTC timestamp day and each day carries a zero-filled event-type breakdown.
    Optional ``project_id``/``type`` scopes narrow the calendar (unknown project →
    shared 404 ``project_not_found``); a malformed id, invalid event type or
    out-of-range ``limit`` uses the shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, type=type, limit=limit)


__all__ = ["router"]
