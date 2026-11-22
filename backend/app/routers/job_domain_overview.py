"""Authoritative job-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_job_domain_overview_repository
from ..repositories.job_domain_overview import JobDomainOverviewRepository
from ..schemas.job_domain_overview import JobDomainOverview

router = APIRouter(tags=["jobs", "overview"])


@router.get("/jobs/overview", response_model=JobDomainOverview)
def job_domain_overview(
    overview: Annotated[
        JobDomainOverviewRepository, Depends(get_job_domain_overview_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent jobs to include"),
    ] = 5,
) -> JobDomainOverview:
    """Return a job execution dashboard snapshot from the authoritative store.

    Whole-scope counts, zero-filled status/per-operation breakdowns and
    success/timing signals agree with ``/jobs/stats``; ``recent_jobs`` is a
    bounded newest-first page from ``/jobs/feed``. An unknown ``project_id``
    uses the shared 404 envelope; a malformed id or an out-of-range
    ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
