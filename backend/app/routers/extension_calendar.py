"""Authoritative extension-installation calendar endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_extension_calendar_repository
from ..repositories.extension_calendar import ExtensionCalendarRepository
from ..schemas.extension_calendar import ExtensionCalendar
from ..schemas.provider import ExtensionStatus, ExtensionType

router = APIRouter(tags=["extensions", "calendar"])


@router.get("/extensions/calendar", response_model=ExtensionCalendar)
def extension_calendar(
    repo: Annotated[
        ExtensionCalendarRepository, Depends(get_extension_calendar_repository)
    ],
    type: Annotated[
        ExtensionType | None, Query(description="Filter by canonical extension type")
    ] = None,
    status: Annotated[
        ExtensionStatus | None, Query(description="Filter by canonical extension status")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> ExtensionCalendar:
    """Return a newest-first page of daily installation buckets.

    Only days with installations are returned; ``total`` and ``total_extensions``
    count the whole filtered scope before the ``limit`` page. An invalid filter
    value or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.calendar(type=type, status=status, limit=limit)


__all__ = ["router"]
