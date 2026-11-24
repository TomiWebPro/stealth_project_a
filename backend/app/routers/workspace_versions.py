"""Authoritative workspace version-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_versions_repository
from ..repositories.workspace_versions import WorkspaceVersionsRepository
from ..schemas.workspace_versions import WorkspaceVersionBoard

router = APIRouter(tags=["workspace", "versions"])


@router.get("/workspace/versions", response_model=WorkspaceVersionBoard)
def workspace_versions(
    repo: Annotated[
        WorkspaceVersionsRepository,
        Depends(get_workspace_versions_repository),
    ],
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many version records to include in the page"),
    ] = 20,
) -> WorkspaceVersionBoard:
    """Return a bounded page of authoritative per-version snapshots.

    Each row reuses the canonical single-version overview derivation so the board
    cannot drift from ``/assets/{asset_id}/versions/{version}/overview``.
    ``total`` and the ascending ``by_version`` breakdown describe the whole
    filtered scope; only ``versions`` is bounded by ``limit``. An unknown
    ``project_id`` uses the shared 404 envelope; an out-of-range ``limit`` or a
    malformed ``project_id`` uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, limit=limit)


__all__ = ["router"]
