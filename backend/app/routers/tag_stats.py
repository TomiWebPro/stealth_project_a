"""Authoritative tag statistics endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_tag_stats_repository
from ..repositories.tag_stats import TagStatsRepository
from ..schemas.tag_stats import TagStats

router = APIRouter(tags=["tags", "statistics"])


@router.get("/tags/stats", response_model=TagStats)
def tag_stats(
    stats: Annotated[TagStatsRepository, Depends(get_tag_stats_repository)],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
) -> TagStats:
    """Tag-index metrics derived from the authoritative asset store.

    Zero-filled-safe counts (distinct tags, tagged assets, distinct asset-to-tag
    assignments, a 3-decimal average and the most-used tag), per-project
    activity and generation time. All counts are unbounded and derived fresh on
    every call; an unknown ``project_id`` raises the shared 404 envelope and a
    malformed one uses the shared 422 validation envelope.
    """
    return stats.stats(project_id=project_id)


__all__ = ["router"]
