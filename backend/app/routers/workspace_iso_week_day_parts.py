"""Authoritative workspace activity ISO-week/day-part directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_day_parts_repository
from ..repositories.workspace_iso_week_day_parts import WorkspaceIsoWeekDayPartsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_day_parts import WorkspaceIsoWeekDayParts

router = APIRouter(tags=["workspace", "iso-week-day-parts"])


@router.get("/workspace/iso-week-day-parts", response_model=WorkspaceIsoWeekDayParts)
def workspace_iso_week_day_parts(
    repo: Annotated[
        WorkspaceIsoWeekDayPartsRepository,
        Depends(get_workspace_iso_week_day_parts_repository),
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
) -> WorkspaceIsoWeekDayParts:
    """Return a zero-filled per-domain ISO-week × day-part heatmap.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 212 cells are ordered w01..w53 (ISO week-of-year numbers; ``w53``
    only fills in 53-week years), each with night, morning, afternoon, evening;
    ``peak_week_day_part``/``busiest_week_day_part`` break ties by the lowest
    cell (w01 first, night first). Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.iso_week_day_parts(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
