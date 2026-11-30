"""Authoritative workspace activity ISO-week/day-type directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_day_types_repository
from ..repositories.workspace_iso_week_day_types import WorkspaceIsoWeekDayTypesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_day_types import WorkspaceIsoWeekDayTypes

router = APIRouter(tags=["workspace", "iso-week-day-types"])


@router.get("/workspace/iso-week-day-types", response_model=WorkspaceIsoWeekDayTypes)
def workspace_iso_week_day_types(
    repo: Annotated[
        WorkspaceIsoWeekDayTypesRepository,
        Depends(get_workspace_iso_week_day_types_repository),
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
) -> WorkspaceIsoWeekDayTypes:
    """Return a zero-filled per-domain ISO-week × weekday/weekend directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 106 cells are ordered w01 first (``w01``..``w53``), weekday before
    weekend; ``peak_week_day_type``/``busiest_week_day_type`` break ties by the
    lowest cell (w01 first, then weekday before weekend). Every canonical domain
    is emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and scopes
    only the domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.iso_week_day_types(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
