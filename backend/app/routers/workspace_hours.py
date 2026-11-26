"""Authoritative workspace activity hour-of-day profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_hours_repository
from ..repositories.workspace_hours import WorkspaceHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_hours import WorkspaceHours

router = APIRouter(tags=["workspace", "hours"])


@router.get("/workspace/hours", response_model=WorkspaceHours)
def workspace_hours(
    repo: Annotated[
        WorkspaceHoursRepository,
        Depends(get_workspace_hours_repository),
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
) -> WorkspaceHours:
    """Return a zero-filled per-domain UTC hour-of-day profile directory.

    Each domain's hour buckets come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. Hours are 0..23 in ascending order; ``peak_hour``/``busiest_hour``
    break ties by the lowest hour. Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
