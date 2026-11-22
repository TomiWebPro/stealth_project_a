"""Authoritative comment-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_comment_domain_overview_repository
from ..repositories.comment_domain_overview import CommentDomainOverviewRepository
from ..schemas.comment_domain_overview import CommentDomainOverview

router = APIRouter(tags=["comments", "overview"])


@router.get("/comments/overview", response_model=CommentDomainOverview)
def comment_domain_overview(
    overview: Annotated[
        CommentDomainOverviewRepository,
        Depends(get_comment_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent comments to include"),
    ] = 5,
) -> CommentDomainOverview:
    """Return a comment dashboard snapshot from the authoritative stores.

    Whole-scope counts, the zero-filled reference/per-project/per-author
    breakdowns and recency agree with ``/comments/stats``; ``recent_comments``
    is a bounded newest-first page from ``/comments/feed``. An unknown project
    uses the shared 404 envelope; a malformed id or out-of-range
    ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
