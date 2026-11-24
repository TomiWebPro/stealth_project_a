"""Authoritative workspace search-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_search_repository
from ..repositories.workspace_search import WorkspaceSearchRepository
from ..schemas.search import SearchResultKind
from ..schemas.workspace_search import WorkspaceSearchBoard

router = APIRouter(tags=["workspace", "search"])


@router.get("/workspace/search", response_model=WorkspaceSearchBoard)
def workspace_search(
    repo: Annotated[
        WorkspaceSearchRepository,
        Depends(get_workspace_search_repository),
    ],
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow the board to one project"),
    ] = None,
    kind: Annotated[
        SearchResultKind | None,
        Query(description="Narrow the board to one document kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many documents to include in the page"),
    ] = 20,
) -> WorkspaceSearchBoard:
    """Return a bounded page of authoritative per-document snapshots.

    Each row carries the joined project context and the project-scoped counts
    reused from ``/search/{kind}/{id}/overview`` so the board cannot drift from
    that view. Rows follow the canonical ``/search/feed`` newest-first
    ``(updated_at, kind, id)`` order; ``total`` counts every document in scope
    before the bounded ``limit`` page and the zero-filled ``by_kind`` breakdown
    agrees with ``/search/stats`` for the same ``project_id``. Optional
    ``project_id``/``kind`` filters narrow rows and ``total`` together (the
    breakdown keeps describing the whole project scope). An unknown project uses
    the shared 404 envelope; a malformed id, invalid kind or out-of-range
    ``limit`` uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
