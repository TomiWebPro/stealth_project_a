"""Authoritative unified timeline statistics endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_timeline_stats_repository
from ..repositories.timeline_stats import TimelineStatsRepository
from ..schemas.timeline_stats import TimelineStats

router = APIRouter(tags=["timeline", "statistics"])


@router.get("/timeline/stats", response_model=TimelineStats)
def get_timeline_stats(
    timeline_stats: Annotated[
        TimelineStatsRepository, Depends(get_timeline_stats_repository)
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
) -> TimelineStats:
    """Timeline metrics derived from the authoritative cross-domain stream.

    Zero-filled per-kind breakdown, per-project entry counts, distinct project
    total and newest-entry recency. An unknown ``project_id`` uses the shared 404
    envelope; a malformed ``project_id`` uses the shared 422 validation envelope.
    """
    return timeline_stats.stats(project_id=project_id)


__all__ = ["router"]
