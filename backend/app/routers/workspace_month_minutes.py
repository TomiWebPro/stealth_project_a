"""Authoritative workspace activity month/minute directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_minutes_repository
from ..repositories.workspace_month_minutes import WorkspaceMonthMinutesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_minutes import WorkspaceMonthMinutes

router = APIRouter(tags=["workspace", "month-minutes"])


@router.get("/workspace/month-minutes", response_model=WorkspaceMonthMinutes)
def workspace_month_minutes(
    repo: Annotated[
        WorkspaceMonthMinutesRepository,
        Depends(get_workspace_month_minutes_repository),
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
) -> WorkspaceMonthMinutes:
    """Return a zero-filled per-domain January-first month × UTC-minute directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 720 cells are ordered January first (``jan``..``dec``), each minute
    ascending 0..59; ``peak_month_minute``/``busiest_month_minute`` break ties by
    the lowest cell (January first, then lowest minute). Every canonical domain
    is emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and scopes
    only the domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.month_minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
