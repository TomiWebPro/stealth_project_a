"""Authoritative workspace event-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_events_repository
from ..repositories.workspace_events import WorkspaceEventsRepository
from ..schemas.operation import JobEventType
from ..schemas.workspace_events import WorkspaceEventBoard

router = APIRouter(tags=["workspace", "events"])


@router.get("/workspace/events", response_model=WorkspaceEventBoard)
def workspace_events(
    repo: Annotated[
        WorkspaceEventsRepository,
        Depends(get_workspace_events_repository),
    ],
    type: Annotated[
        JobEventType | None,
        Query(description="Filter to events of one canonical event type"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many events to include in the page"),
    ] = 20,
) -> WorkspaceEventBoard:
    """Return a bounded page of authoritative per-event snapshots.

    Each row reuses the canonical single-event overview derivation so the board
    cannot drift from ``/jobs/{job_id}/events/{seq}/overview``. ``total`` and the
    zero-filled type breakdown describe the whole filtered scope; only ``events``
    is bounded by ``limit``. An unknown ``project_id`` uses the shared 404
    envelope; an invalid type or out-of-range ``limit`` uses the shared 422
    envelope.
    """
    return repo.board(type=type, project_id=project_id, limit=limit)


__all__ = ["router"]
