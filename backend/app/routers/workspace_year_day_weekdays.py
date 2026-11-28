"""Authoritative workspace activity day-of-year/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_day_weekdays_repository
from ..repositories.workspace_year_day_weekdays import (
    WorkspaceYearDayWeekdaysRepository,
)
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_day_weekdays import WorkspaceYearDayWeekdays

router = APIRouter(tags=["workspace", "year-day-weekdays"])


@router.get("/workspace/year-day-weekdays", response_model=WorkspaceYearDayWeekdays)
def workspace_year_day_weekdays(
    repo: Annotated[
        WorkspaceYearDayWeekdaysRepository,
        Depends(get_workspace_year_day_weekdays_repository),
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
) -> WorkspaceYearDayWeekdays:
    """Return a zero-filled per-domain d001-first day-of-year × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 2562 cells are ordered by day of year (``d001``..``d366``) each
    with the canonical Monday-first weekdays; ``peak_year_day_weekday``/
    ``busiest_year_day_weekday`` break ties by the lowest cell (day-of-year first,
    Monday first). Every canonical domain is emitted in order; the two whole-scope
    values describe the whole filtered scope. An optional ``domain`` narrows to
    one domain; an optional ``project_id`` validates the project (unknown →
    shared 404 ``project_not_found``) and scopes only the domains with a project
    axis. ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.year_day_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
