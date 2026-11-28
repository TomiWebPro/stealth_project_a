"""Authoritative workspace activity ISO-week/day-type directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_week_day_types_repository
from ..repositories.workspace_week_day_types import WorkspaceWeekDayTypesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_week_day_types import WorkspaceWeekDayTypes

router = APIRouter(tags=["workspace", "week-day-types"])


@router.get("/workspace/week-day-types", response_model=WorkspaceWeekDayTypes)
def workspace_week_day_types(
    repo: Annotated[
        WorkspaceWeekDayTypesRepository,
        Depends(get_workspace_week_day_types_repository),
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
) -> WorkspaceWeekDayTypes:
    """Return a zero-filled per-domain ISO-week × day-type directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 106 cells are ordered ``w01`` first then weekday-before-weekend;
    ``peak_week_day_type``/``busiest_week_day_type`` break ties by the lowest cell
    (``w01`` first, weekday before weekend). Every canonical domain is emitted in
    order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id`` validates
    the project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered (1..1095).
    A malformed id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.week_day_types(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
