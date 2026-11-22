"""Authoritative membership calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_membership_calendar_repository
from ..repositories.membership_calendar import MembershipCalendarRepository
from ..schemas.auth import MemberRole
from ..schemas.membership_calendar import MembershipCalendar

router = APIRouter(tags=["auth", "collaboration", "calendar"])


@router.get("/memberships/calendar", response_model=MembershipCalendar)
def membership_calendar(
    repo: Annotated[
        MembershipCalendarRepository, Depends(get_membership_calendar_repository)
    ],
    org_id: Annotated[UUID | None, Query(description="Scope to one organization")] = None,
    role: Annotated[
        MemberRole | None, Query(description="Filter by canonical membership role")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> MembershipCalendar:
    """Return a newest-first page of daily membership buckets.

    Only days with memberships are returned; ``total`` and ``total_memberships``
    count the whole filtered scope before the ``limit`` page. An
    unknown-but-valid ``org_id`` yields a zero-filled 200; a malformed id, invalid
    ``role`` or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.calendar(org_id=org_id, role=role, limit=limit)


__all__ = ["router"]
