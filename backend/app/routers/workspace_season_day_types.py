"""Authoritative workspace activity season/day-type directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_season_day_types_repository
from ..repositories.workspace_season_day_types import WorkspaceSeasonDayTypesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_season_day_types import WorkspaceSeasonDayTypes

router = APIRouter(tags=["workspace", "season-day-types"])


@router.get("/workspace/season-day-types", response_model=WorkspaceSeasonDayTypes)
def workspace_season_day_types(
    repo: Annotated[
        WorkspaceSeasonDayTypesRepository,
        Depends(get_workspace_season_day_types_repository),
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
) -> WorkspaceSeasonDayTypes:
    """Return a zero-filled per-domain spring-first season × day-type directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The eight cells are ordered spring-first (Mar-May, Jun-Aug, Sep-Nov,
    Dec-Feb), each with weekday-before-weekend;
    ``peak_season_day_type``/``busiest_season_day_type`` break ties by the lowest
    cell (season first, weekday before weekend). Every canonical domain is emitted
    in order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id`` validates
    the project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered (1..1095).
    A malformed id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.season_day_types(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
