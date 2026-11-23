"""Authoritative organization-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``OrganizationStatsRepository.stats`` supplies the whole-scope membership totals,
the zero-filled role breakdown, the per-organization member counts and the
newest-organization recency, while ``OrganizationFeedRepository.feed`` supplies
the bounded newest-first recent organizations. Both read the same authoritative
auth collections, so there is no second index to maintain and removing this
router leaves no collection behind.

Only ``recent_organizations`` is bounded by ``recent_limit``; the counts,
breakdowns and recency signal always describe the whole filtered scope. An
optional ``org_id`` narrows both derivations identically, so an unknown-but-valid
id yields a zero-filled snapshot (matching the two source views) and a malformed
id uses the shared 422 envelope at the router.

Mirrors ``frontend/src/types/organizationDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.organization_domain_overview import (
    OrganizationDomainOverview,
    OrganizationDomainOverviewCounts,
)
from .base import BaseRepository
from .organization_feed import OrganizationFeedRepository
from .organization_stats import OrganizationStatsRepository


class OrganizationDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: OrganizationStatsRepository,
        feed: OrganizationFeedRepository,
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
    ) -> OrganizationDomainOverview:
        """Build a fresh organization snapshot combining the stats and feed views."""
        # Both derivations scope identically to org_id and read the same auth
        # store. The feed returns newest-first (created_at, org_id) with a stable
        # id tie-break; recent_limit >= 1 is enforced at the router.
        feed = self.feed.feed(org_id=org_id, limit=recent_limit)
        stats = self.stats.stats(org_id=org_id)

        return OrganizationDomainOverview(
            counts=OrganizationDomainOverviewCounts(
                total_organizations=stats.total_organizations,
                total_members=stats.total_members,
                total_users=stats.total_users,
                average_members_per_org=stats.average_members_per_org,
            ),
            by_role=stats.by_role,
            by_organization=stats.by_organization,
            recent_organizations=feed.items,
            newest_org_at=stats.newest_org_at,
            generated_at=self.clock(),
        )


__all__ = ["OrganizationDomainOverviewRepository"]
