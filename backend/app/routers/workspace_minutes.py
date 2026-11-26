"""Authoritative workspace activity minute-of-hour profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_minutes_repository
from ..repositories.workspace_minutes import WorkspaceMinutesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_minutes import WorkspaceMinutes

router = APIRouter(tags=["workspace", "minutes"])


@router.get("/workspace/minutes", response_model=WorkspaceMinutes)
def workspace_minutes(
    repo: Annotated[
        WorkspaceMinutesRepository,
        Depends(get_workspace_minutes_repository),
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
) -> WorkspaceMinutes:
    """Return a zero-filled per-domain UTC minute-of-hour profile directory.

    Each domain's minute buckets come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. Minutes are 0..59 in ascending order; ``peak_minute``/``busiest_minute``
    break ties by the lowest minute. Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
