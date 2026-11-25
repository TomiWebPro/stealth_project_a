"""Authoritative workspace orchestration-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_orchestration_repository
from ..repositories.workspace_orchestration import WorkspaceOrchestrationRepository
from ..schemas.orchestration_feed import OrchestrationFeedKind
from ..schemas.workspace_orchestration import WorkspaceOrchestrationBoard

router = APIRouter(tags=["workspace", "orchestration"])


@router.get("/workspace/orchestration", response_model=WorkspaceOrchestrationBoard)
def workspace_orchestration(
    repo: Annotated[
        WorkspaceOrchestrationRepository,
        Depends(get_workspace_orchestration_repository),
    ],
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow the board to one project"),
    ] = None,
    kind: Annotated[
        OrchestrationFeedKind | None,
        Query(description="Narrow the board to one canonical orchestration kind"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many entries to include in the page"),
    ] = 50,
) -> WorkspaceOrchestrationBoard:
    """Return a bounded page of authoritative per-entry orchestration snapshots.

    Each row carries the whole-entry count block reused from that entry's single
    ``/orchestration/plans/{id}/overview`` or ``/orchestration/runs/{id}/overview``
    derivation so the board cannot drift from it. Rows follow the canonical
    ``/orchestration/feed`` newest-first ``(created_at, kind, id)`` order; ``total``
    counts every entry in scope before the bounded ``limit`` page and the
    zero-filled ``by_stage`` breakdown agrees with ``/orchestration/stats`` for the
    same optional ``project_id`` scope. Optional ``project_id``/``kind`` filters
    narrow rows and ``total`` together (the breakdown keeps describing the whole
    project scope). An unknown project uses the shared 404 envelope; a malformed
    id, invalid kind or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(project_id=project_id, kind=kind, limit=limit)


__all__ = ["router"]
