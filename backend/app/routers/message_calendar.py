"""Authoritative message calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_message_calendar_repository
from ..repositories.message_calendar import MessageCalendarRepository
from ..schemas.conversation import MessageRole
from ..schemas.message_calendar import MessageCalendar

router = APIRouter(tags=["conversations", "calendar"])


@router.get("/messages/calendar", response_model=MessageCalendar)
def message_calendar(
    repo: Annotated[MessageCalendarRepository, Depends(get_message_calendar_repository)],
    conversation_id: Annotated[
        UUID | None, Query(description="Scope to one conversation")
    ] = None,
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    role: Annotated[
        MessageRole | None, Query(description="Filter by message role")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> MessageCalendar:
    """Return a newest-first page of daily message buckets.

    Only days with messages are returned; ``total`` and ``total_messages`` count
    the whole filtered scope before the ``limit`` page. Messages are bucketed by
    their UTC creation day and each day carries a zero-filled message-role
    breakdown. Optional ``conversation_id``/``project_id``/``role`` scopes narrow
    the calendar (unknown conversation/project → shared 404 ``*_not_found``); a
    malformed id, invalid role or out-of-range ``limit`` uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.calendar(
        conversation_id=conversation_id,
        project_id=project_id,
        role=role,
        limit=limit,
    )


__all__ = ["router"]
