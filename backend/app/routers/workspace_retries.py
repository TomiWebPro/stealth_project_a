"""Authoritative workspace retry-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_retries_repository
from ..repositories.workspace_retries import WorkspaceRetriesRepository
from ..schemas.operation import JobStatus
from ..schemas.workspace_retries import WorkspaceRetryBoard

router = APIRouter(tags=["workspace", "jobs"])


@router.get("/workspace/retries", response_model=WorkspaceRetryBoard)
def workspace_retries(
    repo: Annotated[
        WorkspaceRetriesRepository,
        Depends(get_workspace_retries_repository),
    ],
    status: Annotated[
        JobStatus | None,
        Query(description="Filter to retried jobs in one canonical lifecycle status"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many retried jobs to include in the page"),
    ] = 20,
) -> WorkspaceRetryBoard:
    """Return a bounded page of authoritative per-retried-job snapshots.

    Each row reuses the canonical single-retry overview derivation so the board
    cannot drift from ``/retries/{job_id}/overview``. ``total`` and the
    zero-filled status breakdown describe the whole filtered scope; only
    ``retries`` is bounded by ``limit``. An unknown ``project_id`` uses the
    shared 404 envelope; an invalid status or out-of-range ``limit`` uses the
    shared 422 envelope.
    """
    return repo.board(status=status, project_id=project_id, limit=limit)


__all__ = ["router"]
