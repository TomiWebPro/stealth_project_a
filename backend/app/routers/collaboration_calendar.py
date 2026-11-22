"""Authoritative collaboration-calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_collaboration_calendar_repository
from ..repositories.collaboration_calendar import CollaborationCalendarRepository
from ..schemas.collaboration_calendar import CollaborationCalendar
from ..schemas.collaboration_feed import CollaborationSignal

router = APIRouter(tags=["collaboration", "calendar"])


@router.get("/collaboration/calendar", response_model=CollaborationCalendar)
def get_collaboration_calendar(
    calendar: Annotated[
        CollaborationCalendarRepository, Depends(get_collaboration_calendar_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    signal: Annotated[
        CollaborationSignal | None,
        Query(description="Restrict the calendar to one collaboration signal kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> CollaborationCalendar:
    """Return a newest-first page of daily collaboration-signal buckets.

    Only days with signals are returned; ``total`` and ``total_signals`` count the
    whole filtered scope before the ``limit`` page. Signals are derived from the
    same authoritative presence/comment stores as ``/collaboration/feed`` so the
    two views cannot drift. An unknown ``project_id`` uses the shared 404
    envelope; a malformed id, invalid ``signal`` or out-of-range ``limit`` uses
    the shared 422 envelope.
    """
    return calendar.calendar(project_id=project_id, signal=signal, limit=limit)


__all__ = ["router"]
