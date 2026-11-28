"""Authoritative workspace activity day-type/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_day_type_weekdays_repository
from ..repositories.workspace_day_type_weekdays import WorkspaceDayTypeWeekdaysRepository
from ..schemas.workspace_day_type_weekdays import WorkspaceDayTypeWeekdays
from ..schemas.workspace_domains import WorkspaceDomain

router = APIRouter(tags=["workspace", "day-type-weekdays"])


@router.get("/workspace/day-type-weekdays", response_model=WorkspaceDayTypeWeekdays)
def workspace_day_type_weekdays(
    repo: Annotated[
        WorkspaceDayTypeWeekdaysRepository,
        Depends(get_workspace_day_type_weekdays_repository),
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
) -> WorkspaceDayTypeWeekdays:
    """Return a zero-filled per-domain weekday/weekend × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 14 cells are ordered weekday, weekend, each Monday-first;
    ``peak_day_type_weekday``/``busiest_day_type_weekday`` break ties by the lowest
    cell (weekday first, Monday first). Every canonical domain is emitted in
    order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id`` validates
    the project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.day_type_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
