"""Authoritative collaboration-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_collaboration_domain_overview_repository
from ..repositories.collaboration_domain_overview import (
    CollaborationDomainOverviewRepository,
)
from ..schemas.collaboration_domain_overview import CollaborationDomainOverview

router = APIRouter(tags=["collaboration", "overview"])


@router.get("/collaboration/overview", response_model=CollaborationDomainOverview)
def collaboration_domain_overview(
    overview: Annotated[
        CollaborationDomainOverviewRepository,
        Depends(get_collaboration_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent signals to include"),
    ] = 5,
) -> CollaborationDomainOverview:
    """Return a collaboration dashboard snapshot from the authoritative stores.

    Whole-scope counts, breakdowns and recency agree with ``/collaboration/stats``;
    ``recent_signals`` is a bounded newest-first page from ``/collaboration/feed``.
    An unknown project uses the shared 404 envelope; a malformed id or
    out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
