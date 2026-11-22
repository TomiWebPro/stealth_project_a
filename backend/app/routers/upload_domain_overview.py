"""Authoritative upload-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_upload_domain_overview_repository
from ..repositories.upload_domain_overview import UploadDomainOverviewRepository
from ..schemas.upload_domain_overview import UploadDomainOverview

router = APIRouter(tags=["uploads", "overview"])


@router.get("/uploads/overview", response_model=UploadDomainOverview)
def upload_domain_overview(
    overview: Annotated[
        UploadDomainOverviewRepository,
        Depends(get_upload_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent upload tickets to include"),
    ] = 5,
) -> UploadDomainOverview:
    """Return an upload dashboard snapshot from the authoritative stores.

    Whole-scope counts, the zero-filled pending/complete and per-project
    breakdowns and recency agree with ``/uploads/stats``; ``recent_uploads`` is a
    bounded newest-first page from ``/uploads/feed``. An unknown project uses the
    shared 404 envelope; a malformed id or out-of-range ``recent_limit`` uses the
    shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
