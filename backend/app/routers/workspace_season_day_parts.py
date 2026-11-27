"""Authoritative workspace activity season/day-part directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_season_day_parts_repository
from ..repositories.workspace_season_day_parts import WorkspaceSeasonDayPartsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_season_day_parts import WorkspaceSeasonDayParts

router = APIRouter(tags=["workspace", "season-day-parts"])


@router.get("/workspace/season-day-parts", response_model=WorkspaceSeasonDayParts)
def workspace_season_day_parts(
    repo: Annotated[
        WorkspaceSeasonDayPartsRepository,
        Depends(get_workspace_season_day_parts_repository),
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
) -> WorkspaceSeasonDayParts:
    """Return a zero-filled per-domain season × day-part heatmap.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 16 cells are ordered spring, summer, autumn, winter (meteorological
    seasons), each with night, morning, afternoon, evening;
    ``peak_season_day_part``/``busiest_season_day_part`` break ties by the lowest
    cell (spring first, night first). Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.season_day_parts(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
