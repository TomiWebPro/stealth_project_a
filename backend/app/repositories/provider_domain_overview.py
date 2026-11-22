"""Authoritative provider-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``ProviderStatsRepository.stats`` supplies the whole-scope fleet totals and the
zero-filled status/location/operation breakdowns, while ``ProviderFeedRepository.feed``
supplies a bounded deterministic page of provider rows. Both read the same
``PROVIDERS`` collection, so there is no second index to maintain and removing this
router leaves no collection behind.

Only ``providers`` is bounded by ``limit``; the counts and breakdowns always
describe the whole filtered scope. Both derivations apply the ``location``/``status``
filters identically, so the snapshot always agrees with the filtered ``/providers``,
``/providers/stats`` and ``/providers/feed`` views. Bound/filter validation happens
at the router (shared 422 envelope).

Mirrors ``frontend/src/types/providerDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from ..schemas.common import utcnow
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.provider_domain_overview import (
    ProviderDomainOverview,
    ProviderDomainOverviewCounts,
)
from .base import BaseRepository
from .provider_feed import ProviderFeedRepository
from .provider_stats import ProviderStatsRepository


class ProviderDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: ProviderStatsRepository,
        feed: ProviderFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        location: ProviderLocation | None = None,
        status: ProviderStatus | None = None,
        limit: int = 5,
    ) -> ProviderDomainOverview:
        """Build a fresh provider snapshot combining the stats and feed views."""
        # Both derivations filter identically and read the same PROVIDERS store;
        # the feed is ordered ascending by (name, provider_id) with a stable
        # tie-break. limit >= 1 is enforced at the router.
        feed = self.feed.feed(location=location, status=status, limit=limit)
        stats = self.stats.stats(location=location, status=status)

        return ProviderDomainOverview(
            counts=ProviderDomainOverviewCounts(
                total_providers=stats.total,
                available=stats.available,
                degraded=stats.degraded,
                unavailable=stats.unavailable,
                total_capabilities=stats.total_capabilities,
                unique_operations=stats.unique_operations,
            ),
            by_status=stats.by_status,
            by_location=stats.by_location,
            by_operation=stats.by_operation,
            providers=feed.items,
            generated_at=self.clock(),
        )


__all__ = ["ProviderDomainOverviewRepository"]
