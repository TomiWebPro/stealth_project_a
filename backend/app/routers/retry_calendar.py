"""Authoritative retry calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_retry_calendar_repository
from ..repositories.retry_calendar import RetryCalendarRepository
from ..schemas.retry_calendar import RetryCalendar

router = APIRouter(tags=["retries", "calendar"])


@router.get(
    "/retries/calendar",
    response_model=RetryCalendar,
)
def retry_calendar(
    repo: Annotated[RetryCalendarRepository, Depends(get_retry_calendar_repository)],
    project_id: UUID | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> RetryCalendar:
    """Return a newest-first page of daily retried-job buckets.

    Only days with retried jobs are returned; ``total``, ``total_jobs`` and
    ``total_retries`` count the whole filtered scope before the ``limit`` page.
    An optional ``project_id`` scope uses the shared 404 ``project_not_found``
    envelope for an unknown project, and an out-of-range ``limit`` or malformed
    id uses the shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, limit=limit)


__all__ = ["router"]
