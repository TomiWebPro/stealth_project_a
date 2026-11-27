"""Authoritative workspace activity year/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_weekdays_repository
from ..repositories.workspace_year_weekdays import WorkspaceYearWeekdaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_weekdays import WorkspaceYearWeekdays

router = APIRouter(tags=["workspace", "year-weekdays"])


@router.get("/workspace/year-weekdays", response_model=WorkspaceYearWeekdays)
def workspace_year_weekdays(
    repo: Annotated[
        WorkspaceYearWeekdaysRepository,
        Depends(get_workspace_year_weekdays_repository),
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
) -> WorkspaceYearWeekdays:
    """Return a zero-filled per-domain y0-first year × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 28 cells are ordered by relative year (``y0`` = the anchor year of
    this call, then ``y1``..``y3``) each with the canonical Monday-first
    weekdays; ``peak_year_weekday``/``busiest_year_weekday`` break ties by the
    lowest cell (y0 first, Monday first). Every canonical domain is emitted in
    order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and scopes
    only the domains with a project axis. ``window`` bounds the history
    considered (1..1095, at most four calendar years). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.year_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
