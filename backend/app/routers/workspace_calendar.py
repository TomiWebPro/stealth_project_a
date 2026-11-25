"""Authoritative workspace calendar endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_calendar_repository
from ..repositories.workspace_calendar import WorkspaceCalendarRepository
from ..schemas.workspace_calendar import WorkspaceCalendar, WorkspaceCalendarDomain

router = APIRouter(tags=["workspace", "calendar"])


@router.get("/workspace/calendar", response_model=WorkspaceCalendar)
def workspace_calendar(
    repo: Annotated[
        WorkspaceCalendarRepository,
        Depends(get_workspace_calendar_repository),
    ],
    domain: Annotated[
        WorkspaceCalendarDomain | None,
        Query(description="Narrow to one canonical domain calendar"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped calendars to one project"),
    ] = None,
    days: Annotated[
        int,
        Query(ge=1, le=365, description="How many active days to include"),
    ] = 30,
) -> WorkspaceCalendar:
    """Return a bounded page of authoritative cross-domain daily activity.

    Only days with activity are returned; ``total`` (distinct active days) and
    ``total_events`` (recorded events) count the whole filtered scope before the
    ``days`` page, and ``by_domain`` is a zero-filled whole-scope breakdown. Every
    bucket reuses a domain's own ``/{domain}/calendar`` derivation, so the unified
    calendar cannot drift from the per-domain views. An optional ``domain`` filter
    narrows to one calendar; an optional ``project_id`` validates the project
    (unknown → shared 404 ``project_not_found``) and scopes only the calendars
    with a project axis. A malformed id/domain or out-of-range ``days`` uses the
    shared 422 ``validation_error`` envelope.
    """
    return repo.calendar(domain=domain, project_id=project_id, days=days)


__all__ = ["router"]
