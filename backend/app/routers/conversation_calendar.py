"""Authoritative conversation calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_conversation_calendar_repository
from ..repositories.conversation_calendar import ConversationCalendarRepository
from ..schemas.conversation_calendar import ConversationCalendar

router = APIRouter(tags=["conversations", "calendar"])


@router.get(
    "/conversations/calendar",
    response_model=ConversationCalendar,
)
def conversation_calendar(
    repo: Annotated[ConversationCalendarRepository, Depends(get_conversation_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> ConversationCalendar:
    """Return a newest-first page of daily conversation buckets.

    Only days with conversations are returned; ``total`` and ``total_conversations``
    count the whole filtered scope before the ``limit`` page. Conversations are
    bucketed by their UTC creation day and each day carries a zero-filled
    last-message-role breakdown. An optional ``project_id`` scope (unknown → shared
    404 ``project_not_found``) narrows the calendar, and an out-of-range ``limit``
    or malformed id uses the shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
