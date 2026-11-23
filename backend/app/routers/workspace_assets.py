"""Authoritative workspace asset-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_assets_repository
from ..repositories.workspace_assets import WorkspaceAssetsRepository
from ..schemas.asset import AssetStatus, AssetType
from ..schemas.workspace_assets import WorkspaceAssetBoard

router = APIRouter(tags=["workspace", "assets"])


@router.get("/workspace/assets", response_model=WorkspaceAssetBoard)
def workspace_assets(
    repo: Annotated[
        WorkspaceAssetsRepository, Depends(get_workspace_assets_repository)
    ],
    asset_type: Annotated[
        AssetType | None,
        Query(alias="type", description="Filter to one asset type"),
    ] = None,
    status: Annotated[
        AssetStatus | None, Query(description="Filter to one asset status")
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many assets to include in the page"),
    ] = 20,
) -> WorkspaceAssetBoard:
    """Return a bounded page of authoritative per-asset snapshots.

    Each row reuses the canonical single-asset overview derivation so the board
    cannot drift from ``/assets/{id}/overview``. ``total`` and the zero-filled
    type/status breakdowns describe the whole filtered scope; only ``assets`` is
    bounded by ``limit``. Soft-deleted assets are excluded throughout. An unknown
    ``project_id`` uses the shared 404 envelope; invalid filters or an
    out-of-range ``limit`` use the shared 422 envelope.
    """
    return repo.board(
        asset_type=asset_type,
        status=status,
        project_id=project_id,
        limit=limit,
    )


__all__ = ["router"]
