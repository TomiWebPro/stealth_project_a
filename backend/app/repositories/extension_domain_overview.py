"""Authoritative extension-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``ExtensionStatsRepository.stats`` supplies the whole-scope registry/installation
totals and the zero-filled type/status/permission breakdowns, while
``ExtensionFeedRepository.feed`` supplies a bounded deterministic page of installed
extension rows. Both read the same ``EXTENSIONS``/``EXTENSION_REGISTRY`` collections,
so there is no second index to maintain and removing this router leaves no
collection behind.

Only ``extensions`` is bounded by ``limit``; the counts and breakdowns always
describe the whole filtered scope. Both derivations apply the ``type``/``status``
filters identically, so the snapshot always agrees with the filtered
``/extensions``, ``/extensions/stats`` and ``/extensions/feed`` views. Bound/filter
validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/extensionDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from ..schemas.common import utcnow
from ..schemas.extension_domain_overview import (
    ExtensionDomainOverview,
    ExtensionDomainOverviewCounts,
)
from ..schemas.provider import ExtensionStatus, ExtensionType
from .base import BaseRepository
from .extension_feed import ExtensionFeedRepository
from .extension_stats import ExtensionStatsRepository


class ExtensionDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: ExtensionStatsRepository,
        feed: ExtensionFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        type: ExtensionType | None = None,
        status: ExtensionStatus | None = None,
        limit: int = 50,
    ) -> ExtensionDomainOverview:
        """Build a fresh extension snapshot combining the stats and feed views."""
        # Both derivations filter identically and read the same extension stores;
        # the feed is ordered newest-first by (installed_at, extension_id) with a
        # stable tie-break. limit >= 1 is enforced at the router.
        feed = self.feed.feed(type=type, status=status, limit=limit)
        stats = self.stats.stats(type=type, status=status)

        return ExtensionDomainOverview(
            counts=ExtensionDomainOverviewCounts(
                total_registered=stats.total_registered,
                total_installed=stats.total_installed,
                enabled=stats.enabled,
                signed=stats.signed,
                verified=stats.verified,
                total_permissions=stats.total_permissions,
                unique_permissions=stats.unique_permissions,
                total_capabilities=stats.total_capabilities,
            ),
            by_type=stats.by_type,
            by_status=stats.by_status,
            by_permission=stats.by_permission,
            extensions=feed.items,
            generated_at=self.clock(),
        )


__all__ = ["ExtensionDomainOverviewRepository"]
