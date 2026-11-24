"""Authoritative workspace extension-board endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_extensions_repository
from ..repositories.workspace_extensions import WorkspaceExtensionsRepository
from ..schemas.provider import ExtensionStatus, ExtensionType
from ..schemas.workspace_extensions import WorkspaceExtensionBoard

router = APIRouter(tags=["workspace", "extensions"])


@router.get("/workspace/extensions", response_model=WorkspaceExtensionBoard)
def workspace_extensions(
    repo: Annotated[
        WorkspaceExtensionsRepository,
        Depends(get_workspace_extensions_repository),
    ],
    extension_type: Annotated[
        ExtensionType | None,
        Query(alias="type", description="Filter to one extension type"),
    ] = None,
    status: Annotated[
        ExtensionStatus | None,
        Query(description="Filter to one lifecycle status"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many installed extensions to include in the page"),
    ] = 20,
) -> WorkspaceExtensionBoard:
    """Return a bounded page of authoritative per-extension snapshots.

    Each row reuses the canonical single-extension overview derivation so the board
    cannot drift from ``/extensions/{extension_id}/overview``. ``total`` and the
    zero-filled status/type breakdowns describe the whole filtered scope; only
    ``extensions`` is bounded by ``limit``. An invalid type/status or out-of-range
    ``limit`` uses the shared 422 envelope.
    """
    return repo.board(type=extension_type, status=status, limit=limit)


__all__ = ["router"]
