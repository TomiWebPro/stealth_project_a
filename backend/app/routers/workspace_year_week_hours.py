"""Authoritative workspace activity ISO-week/hour heatmap directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_week_hours_repository
from ..repositories.workspace_year_week_hours import WorkspaceYearWeekHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_week_hours import WorkspaceYearWeekHours

router = APIRouter(tags=["workspace", "year-week-hours"])


@router.get("/workspace/year-week-hours", response_model=WorkspaceYearWeekHours)
def workspace_year_week_hours(
    repo: Annotated[
        WorkspaceYearWeekHoursRepository,
        Depends(get_workspace_year_week_hours_repository),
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
) -> WorkspaceYearWeekHours:
    """Return a zero-filled per-domain w01-first × UTC-hour heatmap directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 1272 cells are ordered ``w01``..``w53`` then hour 0..23;
    ``peak_year_week_hour``/``busiest_year_week_hour`` break ties by the lowest
    cell. Every canonical domain is emitted in order; the two whole-scope values
    describe the whole filtered scope. An optional ``domain`` narrows to one
    domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed id/domain/
    window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.year_week_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
