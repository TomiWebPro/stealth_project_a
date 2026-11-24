"""Authoritative workspace tag-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_tags_repository
from ..repositories.workspace_tags import WorkspaceTagsRepository
from ..schemas.workspace_tags import WorkspaceTagBoard

router = APIRouter(tags=["workspace", "tags"])


@router.get("/workspace/tags", response_model=WorkspaceTagBoard)
def workspace_tags(
    repo: Annotated[
        WorkspaceTagsRepository,
        Depends(get_workspace_tags_repository),
    ],
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow the project breakdown to one project"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many tags to include in the page"),
    ] = 20,
) -> WorkspaceTagBoard:
    """Return a bounded page of authoritative per-tag snapshots.

    Each row reuses the canonical single-tag overview derivation so the board
    cannot drift from ``/tags/{tag}/overview``; rows and ``total`` stay unfiltered
    and agree with ``/tags/feed``. The optional ``project_id`` narrows only the
    zero-filled ``by_project`` breakdown (matching ``/tags/stats`` wire shapes).
    Only ``tags`` is bounded by ``limit``. An invalid filter or out-of-range
    ``limit`` uses the shared 422 envelope; an unknown project uses the shared
    404 envelope.
    """
    return repo.board(project_id=project_id, limit=limit)


__all__ = ["router"]
