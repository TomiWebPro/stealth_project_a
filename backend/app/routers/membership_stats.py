"""Authoritative membership statistics endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_membership_stats_repository
from ..repositories.membership_stats import MembershipStatsRepository
from ..schemas.auth import MemberRole
from ..schemas.membership_stats import MembershipStats

router = APIRouter(tags=["auth", "collaboration", "statistics"])


@router.get("/memberships/stats", response_model=MembershipStats)
def membership_stats(
    stats: Annotated[MembershipStatsRepository, Depends(get_membership_stats_repository)],
    org_id: Annotated[UUID | None, Query(description="Scope the snapshot to one organization")] = None,
    role: Annotated[
        MemberRole | None, Query(description="Filter by canonical membership role")
    ] = None,
) -> MembershipStats:
    """Return workspace membership metrics from the authoritative store.

    Totals, zero-filled role/per-organization breakdowns and recency are derived
    fresh from the ``MEMBERS`` collection, so the unscoped snapshot agrees with
    ``GET /orgs/stats`` and ``GET /users/stats``. An unknown-but-valid ``org_id``
    yields a zero-filled 200; a malformed id or invalid ``role`` uses the shared
    422 validation envelope.
    """
    return stats.stats(org_id=org_id, role=role)


__all__ = ["router"]
