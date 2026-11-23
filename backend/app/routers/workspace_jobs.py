"""Authoritative workspace job-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_jobs_repository
from ..repositories.workspace_jobs import WorkspaceJobsRepository
from ..schemas.operation import JobStatus
from ..schemas.workspace_jobs import WorkspaceJobBoard

router = APIRouter(tags=["workspace", "jobs"])


@router.get("/workspace/jobs", response_model=WorkspaceJobBoard)
def workspace_jobs(
    repo: Annotated[
        WorkspaceJobsRepository, Depends(get_workspace_jobs_repository)
    ],
    status: Annotated[
        JobStatus | None, Query(description="Filter to one job status")
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many jobs to include in the page"),
    ] = 20,
) -> WorkspaceJobBoard:
    """Return a bounded page of authoritative per-job snapshots.

    Each row reuses the canonical single-job overview derivation so the board
    cannot drift from ``/jobs/{id}/overview``. ``total`` and the zero-filled
    status breakdown describe the whole filtered scope; only ``jobs`` is bounded
    by ``limit``. An unknown ``project_id`` uses the shared 404 envelope; an
    invalid status or out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(status=status, project_id=project_id, limit=limit)


__all__ = ["router"]
