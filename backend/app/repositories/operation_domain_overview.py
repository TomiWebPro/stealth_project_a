"""Authoritative operation-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``OperationStatsRepository.stats`` supplies whole-scope catalog totals and the
deterministic asset-type breakdowns, while ``OperationFeedRepository.feed``
supplies a bounded deterministic page of operation cards. Both derive fresh from
the same ``OPERATION_CATALOG`` (no persisted feed and no second index), so removing
this router leaves nothing behind.

Only ``operations`` is bounded by ``limit``; the counts and breakdowns always
describe the whole filtered scope. Both derivations apply the ``streaming`` and
``provider_id`` filters identically, so the snapshot always agrees with the
filtered ``/operations/stats`` and ``/operations/feed`` views. Bound/filter
validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/operationDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from ..schemas.common import utcnow
from ..schemas.operation_domain_overview import (
    OperationDomainOverview,
    OperationDomainOverviewCounts,
)
from .base import BaseRepository
from .operation_feed import OperationFeedRepository
from .operation_stats import OperationStatsRepository


class OperationDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: OperationStatsRepository,
        feed: OperationFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        streaming: bool | None = None,
        provider_id: str | None = None,
        limit: int = 5,
    ) -> OperationDomainOverview:
        """Build a fresh operation-catalog snapshot combining stats and feed."""
        # Both derivations filter identically and read the same authoritative
        # catalog; the feed is ordered ascending by (title, operation_id). limit
        # >= 1 is enforced at the router.
        feed = self.feed.feed(streaming=streaming, provider_id=provider_id, limit=limit)
        stats = self.stats.stats(streaming=streaming, provider_id=provider_id)

        return OperationDomainOverview(
            counts=OperationDomainOverviewCounts(
                total=stats.total,
                streaming=stats.streaming,
                with_provider=stats.with_provider,
                without_provider=stats.without_provider,
                total_settings=stats.total_settings,
                unique_output_types=stats.unique_output_types,
            ),
            by_output_type=stats.by_output_type,
            by_input_type=stats.by_input_type,
            operations=feed.items,
            generated_at=self.clock(),
        )


__all__ = ["OperationDomainOverviewRepository"]
