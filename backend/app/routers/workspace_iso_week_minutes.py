"""Authoritative workspace activity ISO-week/minute directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_minutes_repository
from ..repositories.workspace_iso_week_minutes import WorkspaceIsoWeekMinutesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_minutes import WorkspaceIsoWeekMinutes

router = APIRouter(tags=["workspace", "iso-week-minutes"])


@router.get("/workspace/iso-week-minutes", response_model=WorkspaceIsoWeekMinutes)
def workspace_iso_week_minutes(
    repo: Annotated[
        WorkspaceIsoWeekMinutesRepository,
        Depends(get_workspace_iso_week_minutes_repository),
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
) -> WorkspaceIsoWeekMinutes:
    """Return a zero-filled per-domain ISO-week × UTC-minute directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 3180 cells are ordered w01 first (``w01``..``w53``), each minute
    ascending 0..59; ``peak_week_minute``/``busiest_week_minute`` break ties by
    the lowest cell (w01 first, then lowest minute). Every canonical domain is
    emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.week_minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
