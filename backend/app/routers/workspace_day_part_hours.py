"""Authoritative workspace activity day-part/hour heatmap directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_day_part_hours_repository
from ..repositories.workspace_day_part_hours import WorkspaceDayPartHoursRepository
from ..schemas.workspace_day_part_hours import WorkspaceDayPartHours
from ..schemas.workspace_domains import WorkspaceDomain

router = APIRouter(tags=["workspace", "day-part-hours"])


@router.get("/workspace/day-part-hours", response_model=WorkspaceDayPartHours)
def workspace_day_part_hours(
    repo: Annotated[
        WorkspaceDayPartHoursRepository,
        Depends(get_workspace_day_part_hours_repository),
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
) -> WorkspaceDayPartHours:
    """Return a zero-filled per-domain night/morning/afternoon/evening × UTC-hour heatmap.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 96 cells are ordered night, morning, afternoon, evening, each
    hour 0..23; ``peak_day_part_hour``/``busiest_day_part_hour`` break ties by
    the lowest cell (night first). Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.day_part_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
