"""Authoritative workspace timeline-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_timeline_repository
from ..repositories.workspace_timeline import WorkspaceTimelineRepository
from ..schemas.timeline import TimelineKind
from ..schemas.workspace_timeline import WorkspaceTimelineBoard

router = APIRouter(tags=["workspace", "timeline"])


@router.get("/workspace/timeline", response_model=WorkspaceTimelineBoard)
def workspace_timeline(
    repo: Annotated[
        WorkspaceTimelineRepository,
        Depends(get_workspace_timeline_repository),
    ],
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow the board to one project"),
    ] = None,
    kind: Annotated[
        TimelineKind | None,
        Query(description="Narrow the board to one canonical timeline kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many entries to include in the page"),
    ] = 50,
) -> WorkspaceTimelineBoard:
    """Return a bounded page of authoritative per-entry timeline snapshots.

    Each row carries the joined project context and the project-scoped counts
    reused from ``/timeline/{entry_key}/overview`` so the board cannot drift from
    that view. Rows follow the canonical ``/timeline`` newest-first
    ``(occurred_at, kind, id)`` order; ``total`` counts every entry in scope before
    the bounded ``limit`` page and the zero-filled ``by_kind`` breakdown agrees
    with ``/timeline/stats`` for the same optional ``project_id`` scope. Optional
    ``project_id``/``kind`` filters narrow rows and ``total`` together (the
    breakdown keeps describing the whole project scope). An unknown project uses
    the shared 404 envelope; a malformed id, invalid kind or out-of-range ``limit``
    uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
