"""Authoritative per-operation job feed endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_operation_job_feed_repository
from ..repositories.operation_job_feed import OperationJobFeedRepository
from ..schemas.operation import JobStatus
from ..schemas.operation_job_feed import OperationJobFeed

router = APIRouter(tags=["operations", "jobs", "feed"])


@router.get("/operations/{operation_id}/jobs", response_model=OperationJobFeed)
def get_operation_job_feed(
    operation_id: str,
    job_feed: Annotated[OperationJobFeedRepository, Depends(get_operation_job_feed_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    job_status: Annotated[
        JobStatus | None, Query(alias="status", description="Filter by job status")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> OperationJobFeed:
    """Return jobs for one catalog operation, newest-first.

    Each item reuses the ``JobFeedItem`` projection from ``GET /jobs/feed`` with
    its project display name joined from the authoritative project store. An
    unknown operation raises the shared 404 ``operation_not_found`` envelope and
    an unknown ``project_id`` the 404 ``project_not_found`` envelope; a malformed
    id, invalid ``status`` or invalid ``limit`` uses the shared 422 envelope.
    """
    return job_feed.feed(
        operation_id=operation_id,
        project_id=project_id,
        status=job_status,
        limit=limit,
    )


__all__ = ["router"]
