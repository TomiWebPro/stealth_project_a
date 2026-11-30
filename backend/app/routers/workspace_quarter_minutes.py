"""Authoritative workspace activity quarter/minute directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_quarter_minutes_repository
from ..repositories.workspace_quarter_minutes import WorkspaceQuarterMinutesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_quarter_minutes import WorkspaceQuarterMinutes

router = APIRouter(tags=["workspace", "quarter-minutes"])


@router.get("/workspace/quarter-minutes", response_model=WorkspaceQuarterMinutes)
def workspace_quarter_minutes(
    repo: Annotated[
        WorkspaceQuarterMinutesRepository,
        Depends(get_workspace_quarter_minutes_repository),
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
) -> WorkspaceQuarterMinutes:
    """Return a zero-filled per-domain q1-first quarter × UTC-minute directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 240 cells are ordered q1 then q2..q4 (calendar quarters), each
    minute ascending 0..59; ``peak_quarter_minute``/``busiest_quarter_minute``
    break ties by the lowest cell (q1 first, then lowest minute). Every canonical
    domain is emitted in order; the two whole-scope values describe the whole
    filtered scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.quarter_minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
