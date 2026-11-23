"""Authoritative workspace command-center overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_overview_repository
from ..repositories.workspace_overview import WorkspaceOverviewRepository
from ..schemas.workspace_overview import WorkspaceOverview

router = APIRouter(prefix="/workspace", tags=["workspace", "overview"])


@router.get("/overview", response_model=WorkspaceOverview)
def workspace_overview(
    overview: Annotated[
        WorkspaceOverviewRepository,
        Depends(get_workspace_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent activity events to include"),
    ] = 5,
) -> WorkspaceOverview:
    """Return a workspace command-center snapshot from the authoritative stores.

    ``counts`` and ``health`` describe the whole requested scope and agree with
    ``GET /dashboard`` and ``GET /workspace/health``; ``recent_activity`` is a
    bounded newest-first page from ``GET /activity``. An unknown project uses
    the shared 404 envelope; a malformed id or out-of-range ``recent_limit``
    uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
