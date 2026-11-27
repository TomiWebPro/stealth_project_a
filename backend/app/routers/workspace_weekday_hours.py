"""Authoritative workspace activity weekday/hour heatmap directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_weekday_hours_repository
from ..repositories.workspace_weekday_hours import WorkspaceWeekdayHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_weekday_hours import WorkspaceWeekdayHours

router = APIRouter(tags=["workspace", "weekday-hours"])


@router.get("/workspace/weekday-hours", response_model=WorkspaceWeekdayHours)
def workspace_weekday_hours(
    repo: Annotated[
        WorkspaceWeekdayHoursRepository,
        Depends(get_workspace_weekday_hours_repository),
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
) -> WorkspaceWeekdayHours:
    """Return a zero-filled per-domain Monday-first weekday × UTC-hour heatmap.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 168 cells are ordered Monday..Sunday, each with hours 0..23;
    ``peak_weekday_hour``/``busiest_weekday_hour`` break ties by the lowest cell
    (Monday first, lowest hour first). Every canonical domain is emitted in
    order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and
    scopes only the domains with a project axis. ``window`` bounds the history
    considered (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.weekday_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
