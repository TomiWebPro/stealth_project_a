"""Authoritative comment calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_comment_calendar_repository
from ..repositories.comment_calendar import CommentCalendarRepository
from ..schemas.comment_calendar import CommentCalendar

router = APIRouter(tags=["comments", "calendar"])


@router.get(
    "/comments/calendar",
    response_model=CommentCalendar,
)
def comment_calendar(
    repo: Annotated[CommentCalendarRepository, Depends(get_comment_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> CommentCalendar:
    """Return a newest-first page of daily comment buckets.

    Only days with comments are returned; ``total`` and ``total_comments`` count
    the whole filtered scope before the ``limit`` page. An optional ``project_id``
    scope (unknown → shared 404 ``project_not_found``) narrows the calendar, and
    an out-of-range ``limit`` uses the shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
