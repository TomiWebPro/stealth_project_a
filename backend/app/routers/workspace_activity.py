"""Authoritative workspace activity-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_activity_repository
from ..repositories.workspace_activity import WorkspaceActivityRepository
from ..schemas.activity import ActivityKind
from ..schemas.workspace_activity import WorkspaceActivityBoard

router = APIRouter(tags=["workspace", "activity"])


@router.get("/workspace/activity", response_model=WorkspaceActivityBoard)
def workspace_activity(
    repo: Annotated[
        WorkspaceActivityRepository,
        Depends(get_workspace_activity_repository),
    ],
    kind: Annotated[
        ActivityKind | None,
        Query(description="Filter to events of one canonical activity kind"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many activity events to include in the page"),
    ] = 20,
) -> WorkspaceActivityBoard:
    """Return a bounded page of authoritative per-event activity snapshots.

    Each row reuses the canonical single-event overview derivation so the board
    cannot drift from ``/activity/{event_id}/overview``. ``total`` and the
    zero-filled kind breakdown describe the whole filtered scope; only
    ``activities`` is bounded by ``limit``. An unknown ``project_id`` uses the
    shared 404 envelope; an invalid kind or out-of-range ``limit`` uses the
    shared 422 envelope.
    """
    return repo.board(kind=kind, project_id=project_id, limit=limit)


__all__ = ["router"]
