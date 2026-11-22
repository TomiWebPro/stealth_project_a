"""Authoritative tag-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_tag_domain_overview_repository
from ..repositories.tag_domain_overview import TagDomainOverviewRepository
from ..schemas.tag_domain_overview import TagDomainOverview

router = APIRouter(tags=["tags", "overview"])


@router.get("/tags/overview", response_model=TagDomainOverview)
def tag_domain_overview(
    overview: Annotated[
        TagDomainOverviewRepository,
        Depends(get_tag_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent tags to include"),
    ] = 5,
) -> TagDomainOverview:
    """Return a tag dashboard snapshot from the authoritative stores.

    Whole-scope counts, the per-project breakdown, most-used tag and recency
    agree with ``/tags/stats`` and ``/tags``; ``recent_tags`` is a bounded
    newest-first page from ``/tags/feed``. An unknown project uses the shared 404
    envelope; a malformed id or out-of-range ``recent_limit`` uses the shared 422
    envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
