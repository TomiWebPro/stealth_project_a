"""Authoritative capability-catalog statistics endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from ..deps import get_capability_stats_repository
from ..repositories.capability_stats import CapabilityStatsRepository
from ..schemas.capability_stats import CapabilityStats

router = APIRouter(tags=["capabilities", "stats"])


@router.get(
    "/capabilities/stats",
    response_model=CapabilityStats,
)
def capability_stats(
    stats: Annotated[CapabilityStatsRepository, Depends(get_capability_stats_repository)],
) -> CapabilityStats:
    """Return capability-catalog metrics derived from authoritative stores.

    A capability is known when it is in the versioned operation catalog or
    advertised by at least one provider. All counts are unbounded and derived
    fresh on every call; the request-id header is set on every path.
    """
    return stats.stats()


__all__ = ["router"]
