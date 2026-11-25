"""Authoritative workspace activity-streak directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_streaks_repository
from ..repositories.workspace_streaks import WorkspaceStreaksRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_streaks import WorkspaceStreaks

router = APIRouter(tags=["workspace", "streaks"])


@router.get("/workspace/streaks", response_model=WorkspaceStreaks)
def workspace_streaks(
    repo: Annotated[
        WorkspaceStreaksRepository,
        Depends(get_workspace_streaks_repository),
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
        Query(ge=1, le=365, description="Days of activity history to consider"),
    ] = 90,
) -> WorkspaceStreaks:
    """Return a zero-filled per-domain activity-streak directory.

    ``current_streak``/``longest_streak``/``active_days`` come from each domain's
    own ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. Every canonical domain is emitted in order; the two
    whole-scope values describe the whole filtered scope. An optional ``domain``
    narrows to one domain; an optional ``project_id`` validates the project
    (unknown → shared 404 ``project_not_found``) and scopes only the domains with
    a project axis. ``window`` bounds the history considered (1..365). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.streaks(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
