"""Authoritative workspace activity ISO-week/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_weekdays_repository
from ..repositories.workspace_iso_week_weekdays import WorkspaceIsoWeekWeekdaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_weekdays import WorkspaceIsoWeekWeekdays

router = APIRouter(tags=["workspace", "iso-week-weekdays"])


@router.get("/workspace/iso-week-weekdays", response_model=WorkspaceIsoWeekWeekdays)
def workspace_iso_week_weekdays(
    repo: Annotated[
        WorkspaceIsoWeekWeekdaysRepository,
        Depends(get_workspace_iso_week_weekdays_repository),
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
) -> WorkspaceIsoWeekWeekdays:
    """Return a zero-filled per-domain w01-first ISO-week × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 371 cells are ordered by ISO week of year (``w01``..``w53``) each
    with the canonical Monday-first weekdays; ``peak_week_weekday``/
    ``busiest_week_weekday`` break ties by the lowest cell (w01 first, Monday
    first). Every canonical domain is emitted in order; the two whole-scope
    values describe the whole filtered scope. An optional ``domain`` narrows to
    one domain; an optional ``project_id`` validates the project (unknown →
    shared 404 ``project_not_found``) and scopes only the domains with a project
    axis. ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.week_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
