"""Authoritative workspace activity half-year/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_half_year_weekdays_repository
from ..repositories.workspace_half_year_weekdays import WorkspaceHalfYearWeekdaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_half_year_weekdays import WorkspaceHalfYearWeekdays

router = APIRouter(tags=["workspace", "half-year-weekdays"])


@router.get("/workspace/half-year-weekdays", response_model=WorkspaceHalfYearWeekdays)
def workspace_half_year_weekdays(
    repo: Annotated[
        WorkspaceHalfYearWeekdaysRepository,
        Depends(get_workspace_half_year_weekdays_repository),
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
) -> WorkspaceHalfYearWeekdays:
    """Return a zero-filled per-domain h1-first half-year × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 14 cells are ordered h1 (Jan-Jun) then h2 (Jul-Dec), each with
    the canonical Monday-first weekdays; ``peak_half_weekday``/
    ``busiest_half_weekday`` break ties by the lowest cell (h1 first, Monday
    first). Every canonical domain is emitted in order; the two whole-scope
    values describe the whole filtered scope. An optional ``domain`` narrows to
    one domain; an optional ``project_id`` validates the project (unknown →
    shared 404 ``project_not_found``) and scopes only the domains with a project
    axis. ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.half_year_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
