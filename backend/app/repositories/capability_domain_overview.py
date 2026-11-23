"""Authoritative capability-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``CapabilityStatsRepository.stats`` supplies the whole-scope catalog totals and
the zero-filled provider health/location breakdowns, while
``CapabilityFeedRepository.feed`` supplies a bounded deterministic page of
capability rows. Both read the same versioned ``OPERATION_CATALOG`` and provider
store, so there is no second index to maintain and removing this router leaves
no collection behind.

Only ``capabilities`` is bounded by ``limit``; the counts and breakdowns always
describe the whole filtered scope. Both derivations apply the ``location``/
``status`` filters identically, so the snapshot always agrees with the filtered
``/capabilities/feed`` view and with the unfiltered ``/capabilities/stats`` view
when no filters are given. Bound/filter validation happens at the router (shared
422 envelope).

Mirrors ``frontend/src/types/capabilityDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from ..schemas.capability_domain_overview import (
    CapabilityDomainOverview,
    CapabilityDomainOverviewCounts,
)
from ..schemas.common import utcnow
from .base import BaseRepository
from .capability_feed import CapabilityFeedRepository
from .capability_stats import CapabilityStatsRepository


class CapabilityDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: CapabilityStatsRepository,
        feed: CapabilityFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        location: str | None = None,
        status: str | None = None,
        limit: int = 5,
    ) -> CapabilityDomainOverview:
        """Build a fresh capability snapshot combining the stats and feed views."""
        # Both derivations filter identically and read the same catalog/provider
        # stores. The feed is ordered ascending by operation_id with a stable
        # tie-break; limit >= 1 is enforced at the router.
        feed = self.feed.feed(location=location, status=status, limit=limit)
        stats = self.stats.stats(location=location, status=status)

        return CapabilityDomainOverview(
            counts=CapabilityDomainOverviewCounts(
                total=stats.total,
                in_catalog=stats.in_catalog,
                provider_only=stats.provider_only,
                advertised=stats.advertised,
                unadvertised=stats.unadvertised,
                schema_aligned=stats.schema_aligned,
                schema_drifted=stats.schema_drifted,
            ),
            by_status=stats.by_status,
            by_location=stats.by_location,
            capabilities=feed.items,
            generated_at=self.clock(),
        )


__all__ = ["CapabilityDomainOverviewRepository"]
