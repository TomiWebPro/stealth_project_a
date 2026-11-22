"""Authoritative user/account calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_user_calendar_repository
from ..repositories.user_calendar import UserCalendarRepository
from ..schemas.user_calendar import UserCalendar

router = APIRouter(tags=["auth", "collaboration", "calendar"])


@router.get("/users/calendar", response_model=UserCalendar)
def get_user_calendar(
    user_calendar: Annotated[
        UserCalendarRepository, Depends(get_user_calendar_repository)
    ],
    org_id: Annotated[
        UUID | None, Query(description="Scope joined membership counts to one organization")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> UserCalendar:
    """Return a newest-first page of daily account buckets.

    Only days with accounts are returned; ``total``, ``total_users`` and
    ``by_avatar`` count the whole scope before the ``limit`` page. Account
    identity metrics stay global under an ``org_id`` scope while
    ``total_memberships`` narrows to that organization. An invalid ``limit`` or
    malformed ``org_id`` uses the shared 422 validation envelope.
    """
    return user_calendar.calendar(org_id=org_id, limit=limit)


__all__ = ["router"]
