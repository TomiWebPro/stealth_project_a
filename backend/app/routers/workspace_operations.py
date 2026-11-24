"""Authoritative workspace operation-board endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_operations_repository
from ..repositories.workspace_operations import WorkspaceOperationsRepository
from ..schemas.workspace_operations import WorkspaceOperationBoard

router = APIRouter(tags=["workspace", "operations"])


@router.get("/workspace/operations", response_model=WorkspaceOperationBoard)
def workspace_operations(
    repo: Annotated[
        WorkspaceOperationsRepository,
        Depends(get_workspace_operations_repository),
    ],
    streaming: Annotated[
        bool | None,
        Query(description="Narrow the board to streaming operations"),
    ] = None,
    provider_id: Annotated[
        str | None,
        Query(description="Narrow the board to one bound provider"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many operations to include in the page"),
    ] = 20,
) -> WorkspaceOperationBoard:
    """Return a bounded page of authoritative per-operation snapshots.

    Each row reuses the canonical single-operation overview derivation so the
    board cannot drift from ``/operations/{operation_id}/overview``. The optional
    ``streaming``/``provider_id`` narrow rows, ``total`` and the zero-filled
    asset-type breakdowns together, matching the filtered ``/operations/feed``
    and ``/operations/stats`` derivations. Only ``operations`` is bounded by
    ``limit``. An invalid filter or out-of-range ``limit`` uses the shared 422
    envelope.
    """
    return repo.board(streaming=streaming, provider_id=provider_id, limit=limit)


__all__ = ["router"]
