"""Authoritative workspace activity minute/hour directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_minute_hours_repository
from ..repositories.workspace_minute_hours import WorkspaceMinuteHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_minute_hours import WorkspaceMinuteHours

router = APIRouter(tags=["workspace", "minute-hours"])


@router.get("/workspace/minute-hours", response_model=WorkspaceMinuteHours)
def workspace_minute_hours(
    repo: Annotated[
        WorkspaceMinuteHoursRepository,
        Depends(get_workspace_minute_hours_repository),
    ],
    domain: Annotated[
        WorkspaceDomain | None,
        Query(description="Narrow to one canonical domain"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped derivations to one project"),
    ] = None,
    window: Annotated[
        int,
        Query(ge=1, le=1095, description="Days of activity history to consider"),
    ] = 365,
) -> WorkspaceMinuteHours:
    """Return a zero-filled per-domain minute-first × hour directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 1440 cells are ordered by UTC minute (``0``..``59``) each with the
    UTC hours (``0``..``23``); ``peak_minute_hour``/``busiest_minute_hour`` break
    ties by the lowest cell (minute first, then hour). Every canonical domain is
    emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and scopes
    only the domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.minute_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
