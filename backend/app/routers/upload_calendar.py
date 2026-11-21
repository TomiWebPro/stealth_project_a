"""Authoritative upload-ticket calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_upload_calendar_repository
from ..repositories.upload_calendar import UploadCalendarRepository
from ..schemas.upload_calendar import UploadCalendar

router = APIRouter(tags=["uploads", "calendar"])


@router.get(
    "/uploads/calendar",
    response_model=UploadCalendar,
)
def upload_calendar(
    repo: Annotated[UploadCalendarRepository, Depends(get_upload_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> UploadCalendar:
    """Return a newest-first page of daily upload-ticket buckets.

    Only days with tickets are returned; ``total`` and ``total_uploads`` count the
    whole filtered scope before the ``limit`` page. An optional ``project_id`` scope
    (unknown → shared 404 ``project_not_found``) narrows the calendar, and an
    out-of-range ``limit`` or malformed id uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
