"""Authoritative workspace activity season/hour heatmap directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_season_hours_repository
from ..repositories.workspace_season_hours import WorkspaceSeasonHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_season_hours import WorkspaceSeasonHours

router = APIRouter(tags=["workspace", "season-hours"])


@router.get("/workspace/season-hours", response_model=WorkspaceSeasonHours)
def workspace_season_hours(
    repo: Annotated[
        WorkspaceSeasonHoursRepository,
        Depends(get_workspace_season_hours_repository),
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
) -> WorkspaceSeasonHours:
    """Return a zero-filled per-domain spring-first × UTC-hour heatmap directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 96 cells are ordered spring..winter then hour 0..23;
    ``peak_season_hour``/``busiest_season_hour`` break ties by the lowest cell.
    Every canonical domain is emitted in order; the two whole-scope values
    describe the whole filtered scope. An optional ``domain`` narrows to one
    domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed id/domain/
    window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.season_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
