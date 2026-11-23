"""Authoritative user-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``UserStatsRepository.stats`` supplies the whole-scope community totals, the
zero-filled role/per-organization membership breakdowns, the 3-decimal average
and the newest-account recency, while ``UserFeedRepository.feed`` supplies the
bounded newest-first account page. Both read the same authoritative auth
collections, so there is no second index to maintain and removing this router
leaves no collection behind.

Only ``recent_users`` is bounded by ``recent_limit``; the counts, breakdowns and
recency signal always describe the whole filtered scope. An optional ``org_id``
narrows both derivations identically (an unknown-but-valid id yields global user
totals with zero-filled memberships, matching the two source views), and a
malformed id uses the shared 422 envelope at the router.

Mirrors ``frontend/src/types/userDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.user_domain_overview import (
    UserDomainOverview,
    UserDomainOverviewCounts,
)
from .base import BaseRepository
from .user_feed import UserFeedRepository
from .user_stats import UserStatsRepository


class UserDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: UserStatsRepository,
        feed: UserFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        org_id: UUID | None = None,
        recent_limit: int = 5,
    ) -> UserDomainOverview:
        """Build a fresh user snapshot combining the stats and feed views."""
        # Both derivations scope identically to org_id and read the same auth
        # store. The feed returns newest-first (created_at, user_id) with a stable
        # id tie-break; recent_limit >= 1 is enforced at the router.
        feed = self.feed.feed(org_id=org_id, limit=recent_limit)
        stats = self.stats.stats(org_id=org_id)

        return UserDomainOverview(
            counts=UserDomainOverviewCounts(
                total_users=stats.total_users,
                with_avatar=stats.with_avatar,
                total_memberships=stats.total_memberships,
                average_memberships_per_user=stats.average_memberships_per_user,
            ),
            by_role=stats.by_role,
            by_organization=stats.by_organization,
            recent_users=feed.items,
            newest_user_at=stats.newest_user_at,
            generated_at=self.clock(),
        )


__all__ = ["UserDomainOverviewRepository"]
