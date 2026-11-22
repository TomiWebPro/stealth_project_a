"""Authoritative project calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_project_calendar_repository
from ..repositories.project_calendar import ProjectCalendarRepository
from ..schemas.project_calendar import ProjectCalendar
from ..schemas.project_stats import ProjectLifecycle

router = APIRouter(tags=["projects", "calendar"])


@router.get(
    "/projects/calendar",
    response_model=ProjectCalendar,
)
def project_calendar(
    repo: Annotated[ProjectCalendarRepository, Depends(get_project_calendar_repository)],
    org_id: Annotated[UUID | None, Query(description="Scope to one organization")] = None,
    lifecycle: Annotated[
        ProjectLifecycle | None, Query(description="Filter by project lifecycle")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> ProjectCalendar:
    """Return a newest-first page of daily project buckets.

    Only days with projects are returned; ``total`` and ``total_projects`` count
    the whole filtered scope before the ``limit`` page. Optional ``org_id``
    (an unknown-but-valid org yields a zero-filled calendar, matching the project
    feed) and ``lifecycle`` filters narrow the calendar; a malformed id, invalid
    ``lifecycle`` or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.calendar(org_id=org_id, lifecycle=lifecycle, limit=limit)


__all__ = ["router"]
