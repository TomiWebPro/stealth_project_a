"""Authoritative workspace activity day-of-year/day-part directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_day_day_parts_repository
from ..repositories.workspace_year_day_day_parts import WorkspaceYearDayDayPartsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_day_day_parts import WorkspaceYearDayDayParts

router = APIRouter(tags=["workspace", "year-day-day-parts"])


@router.get("/workspace/year-day-day-parts", response_model=WorkspaceYearDayDayParts)
def workspace_year_day_day_parts(
    repo: Annotated[
        WorkspaceYearDayDayPartsRepository,
        Depends(get_workspace_year_day_day_parts_repository),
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
) -> WorkspaceYearDayDayParts:
    """Return a zero-filled per-domain day-of-year × day-part heatmap.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 1464 cells are ordered ``d001``..``d366`` (whole-year ``tm_yday``
    numbering; ``d366`` only fills on a leap day), each with night, morning,
    afternoon, evening; ``peak_year_day_day_part``/``busiest_year_day_day_part``
    break ties by the lowest cell (d001 first, night first). Every canonical
    domain is emitted in order; the two whole-scope values describe the whole
    filtered scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.year_day_day_parts(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
