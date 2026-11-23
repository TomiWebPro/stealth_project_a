"""Authoritative membership-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``MembershipStatsRepository.stats`` supplies the whole-scope membership totals,
the zero-filled role breakdown, the per-organization member counts and the
newest-membership recency, while ``MembershipFeedRepository.feed`` supplies a
bounded newest-first page of membership rows. Both read the same authoritative
``MEMBERS``/``ORGANIZATIONS`` collections, so there is no second index to maintain
and removing this router leaves no collection behind.

Only ``recent_memberships`` is bounded by ``recent_limit``; the counts, breakdowns
and recency always describe the whole filtered scope. Both derivations apply the
``org_id``/``role`` scopes identically, so the snapshot always agrees with the
scoped ``/memberships``, ``/memberships/stats`` and ``/memberships/feed`` views.
An unknown-but-valid org yields a zero-filled snapshot (matching both source
views); malformed ids/roles and out-of-range limits use the shared 422 envelope
at the router.

Mirrors ``frontend/src/types/membershipDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.auth import MemberRole
from ..schemas.common import utcnow
from ..schemas.membership_domain_overview import (
    MembershipDomainOverview,
    MembershipDomainOverviewCounts,
)
from .base import BaseRepository
from .membership_feed import MembershipFeedRepository
from .membership_stats import MembershipStatsRepository


class MembershipDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: MembershipStatsRepository,
        feed: MembershipFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        org_id: UUID | None = None,
        role: MemberRole | None = None,
        recent_limit: int = 5,
    ) -> MembershipDomainOverview:
        """Build a fresh membership snapshot combining the stats and feed views."""
        # Both derivations rebuild MEMBERS the same way and read the same auth
        # store. The feed is newest-first by (joined_at, org_id, user_id) with a
        # stable tie-break; recent_limit >= 1 is enforced at the router.
        feed = self.feed.feed(org_id=org_id, role=role, limit=recent_limit)
        stats = self.stats.stats(org_id=org_id, role=role)

        return MembershipDomainOverview(
            counts=MembershipDomainOverviewCounts(
                total_memberships=stats.total_memberships,
                total_organizations=stats.total_organizations,
                total_users=stats.total_users,
                average_memberships_per_user=stats.average_memberships_per_user,
            ),
            by_role=stats.by_role,
            by_organization=stats.by_organization,
            recent_memberships=feed.items,
            newest_membership_at=stats.newest_membership_at,
            generated_at=self.clock(),
        )


__all__ = ["MembershipDomainOverviewRepository"]
