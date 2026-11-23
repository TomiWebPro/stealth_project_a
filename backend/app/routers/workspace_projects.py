"""Authoritative workspace project-board endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_projects_repository
from ..repositories.workspace_projects import WorkspaceProjectsRepository
from ..schemas.project_stats import ProjectLifecycle
from ..schemas.workspace_projects import WorkspaceProjectBoard

router = APIRouter(tags=["workspace", "projects"])


@router.get("/workspace/projects", response_model=WorkspaceProjectBoard)
def workspace_projects(
    repo: Annotated[
        WorkspaceProjectsRepository, Depends(get_workspace_projects_repository)
    ],
    status: Annotated[
        ProjectLifecycle | None, Query(description="Filter to one lifecycle state")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many projects to include in the page"),
    ] = 20,
) -> WorkspaceProjectBoard:
    """Return a bounded page of authoritative per-project snapshots.

    Each row reuses the canonical single-project overview and workspace-health
    derivations so the board cannot drift from ``/projects/{id}/overview`` or
    ``/workspace/health``. ``total`` and the zero-filled lifecycle breakdown
    describe the whole filtered scope; only ``projects`` is bounded by ``limit``.
    An invalid ``status`` or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(status=status, limit=limit)


__all__ = ["router"]
