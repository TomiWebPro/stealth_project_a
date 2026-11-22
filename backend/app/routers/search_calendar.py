"""Authoritative search-document calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_search_calendar_repository
from ..repositories.search_calendar import SearchCalendarRepository
from ..schemas.search import SearchResultKind
from ..schemas.search_calendar import SearchCalendar

router = APIRouter(tags=["search", "calendar"])


@router.get("/search/calendar", response_model=SearchCalendar)
def get_search_calendar(
    search_calendar: Annotated[
        SearchCalendarRepository, Depends(get_search_calendar_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    kind: Annotated[
        SearchResultKind | None,
        Query(description="Restrict the calendar to one document kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> SearchCalendar:
    """Return a newest-first page of daily searchable-document buckets.

    Only days with documents are returned; ``total`` and ``total_documents``
    count the whole filtered scope before the ``limit`` page. Soft-deleted
    assets are excluded, matching ``/search`` and ``/search/feed``. An unknown
    ``project_id`` uses the shared 404 envelope; a malformed id, unknown ``kind``
    or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return search_calendar.calendar(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
