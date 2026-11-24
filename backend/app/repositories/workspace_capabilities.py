"""Authoritative workspace capability-board repository.

The board reuses the canonical capability derivations so it cannot drift:
``CapabilityOverviewRepository.overview`` supplies each row's catalog binding,
sorted-deduplicated advertising provider ids and coverage counts. Rows are paged
from the same authoritative capability feed ``CapabilityFeedRepository.feed``
(backing ``/capabilities/feed``), which orders operations deterministically by
ascending ``operation_id``. The zero-filled ``by_status``/``by_location``
breakdowns are taken verbatim from ``CapabilityStatsRepository.stats`` (backing
``/capabilities/stats``) so the board agrees with that snapshot for the same
optional filters. All reads are fresh on every call — there is no second index to
maintain and removing the router leaves no collection behind.

``total`` counts every capability before the ``limit`` page. The optional
``location``/``status`` filters narrow only the status/location breakdowns (the
same precedent as ``org_id`` narrowing only ``by_role`` on the user board); the
capability list, each row's provider ids/counts and ``total`` stay unfiltered so
they always agree with ``/capabilities/feed`` and ``/capabilities/{id}/overview``.
Filter and ``limit`` validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from ..schemas.common import utcnow
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.workspace_capabilities import WorkspaceCapabilityBoard, WorkspaceCapabilityRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .capability_feed import CapabilityFeedRepository
from .capability_overview import CapabilityOverviewRepository
from .capability_stats import CapabilityStatsRepository

# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every capability in the filtered scope.
_ALL_CAPABILITIES = 10**9


class WorkspaceCapabilitiesRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        capability_feed: CapabilityFeedRepository,
        capability_overview: CapabilityOverviewRepository,
        capability_stats: CapabilityStatsRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.capability_feed = capability_feed
        self.capability_overview = capability_overview
        self.capability_stats = capability_stats

    def board(
        self,
        *,
        location: ProviderLocation | None = None,
        status: ProviderStatus | None = None,
        limit: int = 20,
    ) -> WorkspaceCapabilityBoard:
        """Build a fresh, per-capability snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /capabilities/feed. Unbounded and unfiltered here: rows must agree with
        # the unfiltered /capabilities/{operation_id}/overview. The router bounds
        # `limit`; filters narrow only the breakdowns below.
        feed = self.capability_feed.feed(limit=_ALL_CAPABILITIES)
        # Reuse the canonical stats derivation so the (filtered) breakdowns are
        # byte-for-byte the wire shapes /capabilities/stats emits.
        stats = self.capability_stats.stats(location=location, status=status)

        rows: list[WorkspaceCapabilityRow] = []
        for item in feed.items[:limit]:
            # Feed items come from the authoritative catalog/provider union, so the
            # overview is always resolvable here. Reuse it verbatim for identity,
            # provider ids and counts so each row agrees with
            # GET /capabilities/{operation_id}/overview.
            overview = self.capability_overview.overview(item.operation_id)
            rows.append(
                WorkspaceCapabilityRow(
                    operation_id=overview.operation_id,
                    in_catalog=overview.in_catalog,
                    catalog_title=overview.catalog_title,
                    catalog_version=overview.catalog_version,
                    provider_ids=[provider.provider_id for provider in overview.providers],
                    counts=overview.counts,
                )
            )

        return WorkspaceCapabilityBoard(
            capabilities=rows,
            total=feed.total,
            by_status=stats.by_status,
            by_location=stats.by_location,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceCapabilitiesRepository"]
