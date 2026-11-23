"""Authoritative workspace operational-health endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_health_repository
from ..repositories.workspace_health import WorkspaceHealthRepository
from ..schemas.workspace_health import WorkspaceHealth

router = APIRouter(tags=["workspace", "health"])


@router.get("/workspace/health", response_model=WorkspaceHealth)
def workspace_health(
    health: Annotated[
        WorkspaceHealthRepository,
        Depends(get_workspace_health_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope jobs/storage to one project")] = None,
) -> WorkspaceHealth:
    """Return a workspace readiness snapshot from the authoritative stores.

    Provider fleet, active/failed jobs, storage-versus-quota and extension trust
    are derived fresh on every call. An optional ``project_id`` narrows jobs and
    storage usage to one project (unknown → shared 404 ``project_not_found``,
    malformed → shared 422 ``validation_error``); the provider and extension
    sections stay workspace-wide. Every response carries the request-id header.
    """
    return health.health(project_id=project_id)


__all__ = ["router"]
