"""Authoritative workspace upload-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_uploads_repository
from ..repositories.workspace_uploads import WorkspaceUploadsRepository
from ..schemas.upload_stats import UploadStatus
from ..schemas.workspace_uploads import WorkspaceUploadBoard

router = APIRouter(tags=["workspace", "uploads"])


@router.get("/workspace/uploads", response_model=WorkspaceUploadBoard)
def workspace_uploads(
    repo: Annotated[
        WorkspaceUploadsRepository,
        Depends(get_workspace_uploads_repository),
    ],
    status: Annotated[
        UploadStatus | None,
        Query(description="Filter to tickets in one canonical lifecycle state"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many tickets to include in the page"),
    ] = 20,
) -> WorkspaceUploadBoard:
    """Return a bounded page of authoritative per-ticket snapshots.

    Each row reuses the canonical single-upload overview derivation so the board
    cannot drift from ``/uploads/{id}/overview``. ``total`` and the zero-filled
    status breakdown describe the whole filtered scope; only ``uploads`` is
    bounded by ``limit``. An unknown ``project_id`` uses the shared 404 envelope;
    an invalid status or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(status=status, project_id=project_id, limit=limit)


__all__ = ["router"]
