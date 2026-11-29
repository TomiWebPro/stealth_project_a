"""Authoritative workspace activity year/minute directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_minutes_repository
from ..repositories.workspace_year_minutes import WorkspaceYearMinutesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_minutes import WorkspaceYearMinutes

router = APIRouter(tags=["workspace", "year-minutes"])


@router.get("/workspace/year-minutes", response_model=WorkspaceYearMinutes)
def workspace_year_minutes(
    repo: Annotated[
        WorkspaceYearMinutesRepository,
        Depends(get_workspace_year_minutes_repository),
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
) -> WorkspaceYearMinutes:
    """Return a zero-filled per-domain y0-first relative-year × UTC-minute directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. Years use the canonical y0..y3 relative vocabulary (y0 = the anchor
    year of this call's clock), minutes the 0..59 UTC minute-of-hour vocabulary;
    ``peak_year_minute``/``busiest_year_minute`` break ties by the lowest cell
    (y0 first, then lowest minute). Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.year_minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
