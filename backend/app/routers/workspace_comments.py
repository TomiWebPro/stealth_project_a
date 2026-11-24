"""Authoritative workspace comment-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_comments_repository
from ..repositories.workspace_comments import WorkspaceCommentsRepository
from ..schemas.comment_stats import CommentReference
from ..schemas.workspace_comments import WorkspaceCommentBoard

router = APIRouter(tags=["workspace", "comments"])


@router.get("/workspace/comments", response_model=WorkspaceCommentBoard)
def workspace_comments(
    repo: Annotated[
        WorkspaceCommentsRepository,
        Depends(get_workspace_comments_repository),
    ],
    reference: Annotated[
        CommentReference | None,
        Query(description="Filter to comments of one reference category"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many comments to include in the page"),
    ] = 20,
) -> WorkspaceCommentBoard:
    """Return a bounded page of authoritative per-comment snapshots.

    Each row reuses the canonical single-comment overview derivation so the
    board cannot drift from ``/comments/{id}/overview``. ``total`` and the
    zero-filled reference breakdown describe the whole filtered scope; only
    ``comments`` is bounded by ``limit``. An unknown ``project_id`` uses the
    shared 404 envelope; an invalid reference or out-of-range ``limit`` uses the
    shared 422 envelope.
    """
    return repo.board(reference=reference, project_id=project_id, limit=limit)


__all__ = ["router"]
