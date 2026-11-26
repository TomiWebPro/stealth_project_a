"""Authoritative workspace activity year-profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_years_repository
from ..repositories.workspace_years import WorkspaceYearsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_years import WorkspaceYears

router = APIRouter(tags=["workspace", "years"])


@router.get("/workspace/years", response_model=WorkspaceYears)
def workspace_years(
    repo: Annotated[
        WorkspaceYearsRepository,
        Depends(get_workspace_years_repository),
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
) -> WorkspaceYears:
    """Return a zero-filled per-domain activity year-profile directory.

    Each domain's relative-year record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. ``y0`` is the calendar year of ``generated_at``,
    ``y1`` the year before it, through ``y3``. Every canonical domain is emitted
    in order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and scopes
    only the domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.years(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
