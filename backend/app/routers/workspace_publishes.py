"""Authoritative workspace publish-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_publishes_repository
from ..repositories.workspace_publishes import WorkspacePublishesRepository
from ..schemas.asset import AssetType
from ..schemas.workspace_publishes import WorkspacePublishBoard

router = APIRouter(tags=["workspace", "publishes"])


@router.get("/workspace/publishes", response_model=WorkspacePublishBoard)
def workspace_publishes(
    repo: Annotated[
        WorkspacePublishesRepository,
        Depends(get_workspace_publishes_repository),
    ],
    type: Annotated[
        AssetType | None,
        Query(description="Filter to publications of one canonical asset type"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many publications to include in the page"),
    ] = 20,
) -> WorkspacePublishBoard:
    """Return a bounded page of authoritative per-publication snapshots.

    Each row reuses the canonical single-publish overview derivation so the board
    cannot drift from ``/publishes/{asset_id}/overview``. ``total`` and the
    zero-filled type breakdown describe the whole filtered scope; only
    ``publishes`` is bounded by ``limit``. An unknown ``project_id`` uses the
    shared 404 envelope; an invalid type or out-of-range ``limit`` uses the shared
    422 envelope.
    """
    return repo.board(asset_type=type, project_id=project_id, limit=limit)


__all__ = ["router"]
