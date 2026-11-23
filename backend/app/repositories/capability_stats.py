"""Authoritative capability-catalog statistics repository.

Statistics are derived fresh from the authoritative provider store and versioned
``OPERATION_CATALOG`` on every call, like ``ProviderStatsRepository`` and
``CapabilityOverviewRepository``: there is no second index to drift and removing
the router leaves no collection behind.

A capability is known when it is in the catalog or advertised by at least one
provider (the same rule as ``CapabilityOverviewRepository``), so the union is
partitioned by the emitted counts. ``by_status`` and ``by_location`` count every
provider-to-capability advertisement (matching ``ProviderStats.total_capabilities``)
and are zero-filled over the canonical provider value orders so the wire shape is
identical across the in-memory and SQLite stores. Schema alignment compares each
advertised schema version against the catalog version of the same operation.

Mirrors ``frontend/src/types/capabilityStats.ts`` contracts.
"""

from __future__ import annotations

from typing import get_args

from ..catalog import OPERATION_CATALOG
from ..schemas.capability_stats import CapabilityStats
from ..schemas.common import utcnow
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.provider_stats import ProviderLocationCount, ProviderStatusCount
from ..storage.base import DocumentStore
from .base import BaseRepository
from .providers import ProviderRepository

_STATUSES = tuple(get_args(ProviderStatus))
_LOCATIONS = tuple(get_args(ProviderLocation))


class CapabilityStatsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        providers: ProviderRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.providers = providers

    def stats(
        self,
        *,
        location: str | None = None,
        status: str | None = None,
    ) -> CapabilityStats:
        """Build a fresh capability-catalog snapshot from authoritative stores.

        Optional ``location``/``status`` filters narrow the provider advertisements
        that contribute to the snapshot, matching ``CapabilityFeedRepository.feed``
        and ``GET /capabilities`` discovery. Catalog capabilities stay counted even
        when no provider matches; with no filters (the default, used by
        ``GET /capabilities/stats``) every advertisement contributes.
        """
        catalog_versions = {
            spec.id: spec.schema_version for spec in OPERATION_CATALOG.operations
        }

        # operation id -> every schema version any provider advertises for it.
        advertised_versions: dict[str, set[str]] = {}
        status_counts: dict[str, int] = {value: 0 for value in _STATUSES}
        location_counts: dict[str, int] = {value: 0 for value in _LOCATIONS}

        for provider in self.providers.list():
            if location is not None and provider.location != location:
                continue
            if status is not None and provider.status != status:
                continue
            for capability in provider.capabilities:
                operation = capability.operation_id
                advertised_versions.setdefault(operation, set()).update(
                    capability.schema_versions
                )
                status_counts[provider.status] += 1
                location_counts[provider.location] += 1

        known = set(catalog_versions) | set(advertised_versions)
        advertised_ids = set(advertised_versions)

        schema_aligned = 0
        schema_drifted = 0
        for operation, catalog_version in catalog_versions.items():
            versions = advertised_versions.get(operation)
            if not versions:
                continue  # unadvertised catalog capability
            if catalog_version in versions:
                schema_aligned += 1
            else:
                schema_drifted += 1

        return CapabilityStats(
            total=len(known),
            in_catalog=len(catalog_versions),
            provider_only=len(advertised_ids - set(catalog_versions)),
            advertised=len(advertised_ids),
            unadvertised=len(set(catalog_versions) - advertised_ids),
            schema_aligned=schema_aligned,
            schema_drifted=schema_drifted,
            by_status=[
                ProviderStatusCount(status=value, count=status_counts.get(value, 0))
                for value in _STATUSES
            ],
            by_location=[
                ProviderLocationCount(location=value, count=location_counts.get(value, 0))
                for value in _LOCATIONS
            ],
            generated_at=self.clock(),
        )


__all__ = ["CapabilityStatsRepository"]
