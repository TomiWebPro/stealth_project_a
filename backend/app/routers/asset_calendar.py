"""Authoritative asset calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_asset_calendar_repository
from ..repositories.asset_calendar import AssetCalendarRepository
from ..schemas.asset import AssetType
from ..schemas.asset_calendar import AssetCalendar

router = APIRouter(tags=["assets", "calendar"])


@router.get(
    "/assets/calendar",
    response_model=AssetCalendar,
)
def asset_calendar(
    repo: Annotated[AssetCalendarRepository, Depends(get_asset_calendar_repository)],
    project_id: UUID | None = None,
    type: AssetType | None = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> AssetCalendar:
    """Return a newest-first page of daily asset buckets.

    Only days with live assets are returned; ``total`` and ``total_assets`` count
    the whole filtered scope before the ``limit`` page. Optional ``project_id``
    (unknown → shared 404 ``project_not_found``) and ``type`` filters narrow the
    calendar, and an out-of-range ``limit`` or invalid ``type`` uses the shared
    422 ``validation_error`` envelope.
    """
    return repo.calendar(project_id=project_id, type=type, limit=limit)


__all__ = ["router"]
