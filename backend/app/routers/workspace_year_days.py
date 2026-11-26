"""Authoritative workspace activity day-of-year profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_year_days_repository
from ..repositories.workspace_year_days import WorkspaceYearDaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_year_days import WorkspaceYearDays

router = APIRouter(tags=["workspace", "year-days"])


@router.get("/workspace/year-days", response_model=WorkspaceYearDays)
def workspace_year_days(
    repo: Annotated[
        WorkspaceYearDaysRepository,
        Depends(get_workspace_year_days_repository),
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
) -> WorkspaceYearDays:
    """Return a zero-filled per-domain activity day-of-year profile directory.

    Each domain's day-of-year record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. ``d001``..``d366`` are the stable string keys for
    days 1..366 of the year (``d366`` only fills on a leap day). Every canonical
    domain is emitted in order; the two whole-scope values describe the whole
    filtered scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.days(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
