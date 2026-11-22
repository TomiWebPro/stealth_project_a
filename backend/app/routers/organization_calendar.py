"""Authoritative organization-calendar endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_organization_calendar_repository
from ..repositories.organization_calendar import OrganizationCalendarRepository
from ..schemas.organization_calendar import OrganizationCalendar

router = APIRouter(tags=["organizations", "calendar"])


@router.get("/orgs/calendar", response_model=OrganizationCalendar)
@router.get(
    "/organizations/calendar", response_model=OrganizationCalendar, include_in_schema=False
)
def get_organization_calendar(
    organization_calendar: Annotated[
        OrganizationCalendarRepository, Depends(get_organization_calendar_repository)
    ],
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> OrganizationCalendar:
    """Return a newest-first page of daily organization buckets.

    Only days with organizations are returned; ``total`` and
    ``total_organizations`` count the whole scope before the ``limit`` page. An
    invalid ``limit`` uses the shared 422 envelope.
    """
    return organization_calendar.calendar(limit=limit)


__all__ = ["router"]
