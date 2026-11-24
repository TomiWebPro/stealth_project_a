"""Authoritative workspace lineage-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_lineage_repository
from ..repositories.workspace_lineage import WorkspaceLineageRepository
from ..schemas.workspace_lineage import WorkspaceLineageBoard

router = APIRouter(tags=["workspace", "lineage"])


@router.get("/workspace/lineage", response_model=WorkspaceLineageBoard)
def workspace_lineage(
    repo: Annotated[
        WorkspaceLineageRepository,
        Depends(get_workspace_lineage_repository),
    ],
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many relationships to include in the page"),
    ] = 20,
) -> WorkspaceLineageBoard:
    """Return a bounded page of authoritative per-relationship snapshots.

    Each row reuses the canonical single-relationship overview derivation so the
    board cannot drift from ``/lineage/{relationship_id}/overview``. ``total`` and
    the zero-filled ``by_type`` breakdown describe the whole filtered scope;
    only ``relationships`` is bounded by ``limit``. An unknown ``project_id`` uses
    the shared 404 envelope; an out-of-range ``limit`` or a malformed
    ``project_id`` uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, limit=limit)


__all__ = ["router"]
