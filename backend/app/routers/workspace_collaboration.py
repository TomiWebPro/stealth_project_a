"""Authoritative workspace collaboration-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_collaboration_repository
from ..repositories.workspace_collaboration import WorkspaceCollaborationRepository
from ..schemas.collaboration_feed import CollaborationSignal
from ..schemas.workspace_collaboration import WorkspaceCollaborationBoard

router = APIRouter(tags=["workspace", "collaboration"])


@router.get("/workspace/collaboration", response_model=WorkspaceCollaborationBoard)
def workspace_collaboration(
    repo: Annotated[
        WorkspaceCollaborationRepository,
        Depends(get_workspace_collaboration_repository),
    ],
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow the board to one project"),
    ] = None,
    signal: Annotated[
        CollaborationSignal | None,
        Query(description="Narrow the board to one collaboration signal kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many signals to include in the page"),
    ] = 20,
) -> WorkspaceCollaborationBoard:
    """Return a bounded page of authoritative per-signal snapshots.

    Each row carries the joined project context and the project-scoped counts
    reused from ``/collaboration/{signal_key}/overview`` so the board cannot drift
    from that view. Rows follow the canonical ``/collaboration/feed`` newest-first
    ``(occurred_at, signal_id, signal, project_id)`` order; ``total`` counts every
    signal in scope before the bounded ``limit`` page and the zero-filled
    ``by_state`` breakdown agrees with ``/collaboration/stats`` for the same
    ``project_id``. Optional ``project_id``/``signal`` filters narrow rows and
    ``total`` together (the breakdown keeps describing the whole project scope).
    An unknown project uses the shared 404 envelope; a malformed id, invalid
    signal or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, signal=signal, limit=limit)


__all__ = ["router"]
