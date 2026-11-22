"""Authoritative project-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_project_domain_overview_repository
from ..repositories.project_domain_overview import ProjectDomainOverviewRepository
from ..schemas.project_domain_overview import ProjectDomainOverview

router = APIRouter(tags=["projects", "overview"])


@router.get("/projects/overview", response_model=ProjectDomainOverview)
def project_domain_overview(
    overview: Annotated[
        ProjectDomainOverviewRepository, Depends(get_project_domain_overview_repository)
    ],
    org_id: Annotated[UUID | None, Query(description="Scope to one organization")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent projects to include"),
    ] = 5,
) -> ProjectDomainOverview:
    """Return a project portfolio dashboard snapshot from the authoritative stores.

    Whole-scope counts, the zero-filled lifecycle breakdown and recency agree with
    ``/projects/stats``; ``recent_projects`` is a bounded newest-first page from
    ``/projects/feed``. An unknown-but-valid ``org_id`` yields a zero-filled
    snapshot; a malformed id or an out-of-range ``recent_limit`` uses the shared
    422 envelope.
    """
    return overview.overview(org_id=org_id, recent_limit=recent_limit)


__all__ = ["router"]
