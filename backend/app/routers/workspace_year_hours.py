"""Authoritative workspace activity year-hour heatmap directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_hours_repository
from ..repositories.workspace_year_hours import WorkspaceYearHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_hours import WorkspaceYearHours

router = APIRouter(tags=["workspace", "year-hours"])


@router.get("/workspace/year-hours", response_model=WorkspaceYearHours)
def workspace_year_hours(
    repo: Annotated[
        WorkspaceYearHoursRepository,
        Depends(get_workspace_year_hours_repository),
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
) -> WorkspaceYearHours:
    """Return a zero-filled per-domain y0-first × UTC-hour heatmap directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 96 cells are ordered y0-first then hour 0..23;
    ``peak_year_hour``/``busiest_year_hour`` break ties by the lowest cell.
    Every canonical domain is emitted in order; the two whole-scope values
    describe the whole filtered scope. An optional ``domain`` narrows to one
    domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed id/domain/
    window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.year_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
