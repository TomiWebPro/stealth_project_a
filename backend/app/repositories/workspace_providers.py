"""Authoritative workspace provider-board repository.

The board reuses the canonical single-provider derivation so it cannot drift:
``ProviderOverviewRepository.overview`` supplies each row's identity, advertised
operation ids and coverage counts. Rows are paged from the same authoritative
provider feed ``ProviderFeedRepository.feed`` (backing ``/providers/feed`` and
``/providers/stats``) reads; the zero-filled status/location breakdowns use the
canonical ``ProviderStatus``/``ProviderLocation`` literals and the
``ProviderStatusCount``/``ProviderLocationCount`` wire shapes ``/providers/stats``
uses. All reads are fresh on every call — there is no second index to maintain and
removing the router leaves no collection behind.

The provider registry is static and has no registration timestamp, so rows follow
the feed's deterministic ascending ``(name, provider_id)`` order. ``total`` and the
zero-filled breakdowns count the whole filtered scope before the ``limit`` page.
The optional ``location``/``status`` filters narrow that scope using the same
canonical values the breakdown buckets; filter and ``limit`` validation happens
at the router (shared 422 envelope).
"""

from __future__ import annotations

from collections import Counter
from typing import get_args

from ..schemas.common import utcnow
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.provider_stats import ProviderLocationCount, ProviderStatusCount
from ..schemas.workspace_providers import WorkspaceProviderBoard, WorkspaceProviderRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .provider_feed import ProviderFeedRepository
from .provider_overview import ProviderOverviewRepository

_STATUSES = tuple(get_args(ProviderStatus))
_LOCATIONS = tuple(get_args(ProviderLocation))
# The feed caps its HTTP page (Query le=100); the repository itself has no cap, so
# an effectively unlimited limit yields every provider in the filtered scope.
_ALL_PROVIDERS = 10**9


class WorkspaceProvidersRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        provider_feed: ProviderFeedRepository,
        provider_overview: ProviderOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.provider_feed = provider_feed
        self.provider_overview = provider_overview

    def board(
        self,
        *,
        location: ProviderLocation | None = None,
        status: ProviderStatus | None = None,
        limit: int = 20,
    ) -> WorkspaceProviderBoard:
        """Build a fresh, per-provider snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /providers/feed or /providers/stats. Unbounded here; the router bounds `limit`.
        feed = self.provider_feed.feed(location=location, status=status, limit=_ALL_PROVIDERS)
        items = feed.items

        status_counts = Counter(item.status for item in items)
        by_status = [
            ProviderStatusCount(status=current, count=status_counts.get(current, 0))
            for current in _STATUSES
        ]
        location_counts = Counter(item.location for item in items)
        by_location = [
            ProviderLocationCount(location=current, count=location_counts.get(current, 0))
            for current in _LOCATIONS
        ]

        rows: list[WorkspaceProviderRow] = []
        for item in items[:limit]:
            # Reuse the canonical single-provider derivation so each row agrees with
            # GET /providers/{provider_id}/overview. Feed items come from the same
            # authoritative store, so the overview is always resolvable here.
            overview = self.provider_overview.overview(item.provider_id)
            rows.append(
                WorkspaceProviderRow(
                    provider_id=overview.provider_id,
                    name=overview.name,
                    location=overview.location,
                    status=overview.status,
                    operation_ids=overview.operation_ids,
                    counts=overview.counts,
                )
            )

        return WorkspaceProviderBoard(
            providers=rows,
            total=len(items),
            by_status=by_status,
            by_location=by_location,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceProvidersRepository"]
