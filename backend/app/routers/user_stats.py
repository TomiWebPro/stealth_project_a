"""Authoritative user/community statistics endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_user_stats_repository
from ..repositories.user_stats import UserStatsRepository
from ..schemas.user_stats import UserStats

router = APIRouter(tags=["auth", "collaboration", "statistics"])


@router.get("/users/stats", response_model=UserStats)
def get_user_stats(
    user_stats: Annotated[UserStatsRepository, Depends(get_user_stats_repository)],
    org_id: Annotated[UUID | None, Query(description="Scope membership breakdowns to one organization")] = None,
) -> UserStats:
    """Community metrics derived from the authoritative auth store.

    Zero-filled role and per-organization membership breakdowns, global user
    totals, avatar coverage, a 3-decimal average and newest-account recency. A
    malformed ``org_id`` uses the shared 422 validation envelope; an unknown but
    well-formed id yields global user totals with zero-filled memberships.
    """
    return user_stats.stats(org_id=org_id)


__all__ = ["router"]
