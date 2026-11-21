"""Authoritative job calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_job_calendar_repository
from ..repositories.job_calendar import JobCalendarRepository
from ..schemas.job_calendar import JobCalendar
from ..schemas.operation import JobStatus

router = APIRouter(tags=["jobs", "calendar"])


@router.get(
    "/jobs/calendar",
    response_model=JobCalendar,
)
def job_calendar(
    repo: Annotated[JobCalendarRepository, Depends(get_job_calendar_repository)],
    project_id: UUID | None = None,
    status: JobStatus | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> JobCalendar:
    """Return a newest-first page of daily job buckets.

    Only days with jobs are returned; ``total`` and ``total_jobs`` count the whole
    filtered scope before the ``limit`` page. Optional ``project_id`` (unknown →
    shared 404 ``project_not_found``) and ``status`` filters narrow the calendar,
    and an out-of-range ``limit`` or invalid ``status`` uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, status=status, limit=limit)


__all__ = ["router"]
