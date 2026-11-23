"""Authoritative retry-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_retry_domain_overview_repository
from ..repositories.retry_domain_overview import RetryDomainOverviewRepository
from ..schemas.retry_domain_overview import RetryDomainOverview

router = APIRouter(tags=["jobs", "overview"])


@router.get("/retries/overview", response_model=RetryDomainOverview)
def retry_domain_overview(
    overview: Annotated[
        RetryDomainOverviewRepository,
        Depends(get_retry_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent retries to include"),
    ] = 5,
) -> RetryDomainOverview:
    """Return a retry dashboard snapshot from the authoritative stores.

    Whole-scope counts, breakdowns and recency agree with ``/retries/stats``;
    ``recent_retries`` is a bounded newest-first page from ``/retries/feed``.
    An unknown project uses the shared 404 envelope; a malformed id or
    out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
