"""Authoritative workspace activity day-type/minute directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_day_type_minutes_repository
from ..repositories.workspace_day_type_minutes import WorkspaceDayTypeMinutesRepository
from ..schemas.workspace_day_type_minutes import WorkspaceDayTypeMinutes
from ..schemas.workspace_domains import WorkspaceDomain

router = APIRouter(tags=["workspace", "day-type-minutes"])


@router.get("/workspace/day-type-minutes", response_model=WorkspaceDayTypeMinutes)
def workspace_day_type_minutes(
    repo: Annotated[
        WorkspaceDayTypeMinutesRepository,
        Depends(get_workspace_day_type_minutes_repository),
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
) -> WorkspaceDayTypeMinutes:
    """Return a zero-filled per-domain weekday/weekend × UTC-minute directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 120 cells are ordered weekday first (``weekday`` before
    ``weekend``), each minute ascending 0..59;
    ``peak_day_type_minute``/``busiest_day_type_minute`` break ties by the lowest
    cell (weekday before weekend, then lowest minute). Every canonical domain is
    emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.day_type_minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
