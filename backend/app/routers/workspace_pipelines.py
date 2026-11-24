"""Authoritative workspace pipeline-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_pipelines_repository
from ..repositories.workspace_pipelines import WorkspacePipelinesRepository
from ..schemas.workspace_pipelines import WorkspacePipelineBoard

router = APIRouter(tags=["workspace", "pipelines"])


@router.get("/workspace/pipelines", response_model=WorkspacePipelineBoard)
def workspace_pipelines(
    repo: Annotated[
        WorkspacePipelinesRepository,
        Depends(get_workspace_pipelines_repository),
    ],
    project_id: Annotated[
        UUID | None,
        Query(description="Scope the board to one project"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many chains to include in the page"),
    ] = 20,
) -> WorkspacePipelineBoard:
    """Return a bounded page of authoritative per-chain snapshots.

    Each row reuses the canonical single-chain overview derivation so the board
    cannot drift from ``/pipelines/{chain_id}/overview``. Rows follow the
    canonical ``/pipelines/feed`` newest-first ``(created_at, chain_id)`` order;
    ``total`` counts every chain in scope before the bounded ``limit`` page and
    the ``by_kind``/``by_project`` breakdowns agree with ``/pipelines/stats``.
    An optional ``project_id`` narrows rows, total and breakdowns together. An
    unknown project uses the shared 404 envelope; a malformed id or an invalid
    ``limit`` uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, limit=limit)


__all__ = ["router"]
