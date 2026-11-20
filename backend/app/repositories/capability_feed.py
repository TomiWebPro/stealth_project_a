"""Authoritative capability feed repository.

The feed is derived fresh from the versioned ``OPERATION_CATALOG`` and the same
authoritative provider store that back ``/capabilities``, ``/capabilities/stats``
and ``/capabilities/{id}/overview``. It is a projection, not a second index: there
is no persisted feed collection and removing this router leaves nothing behind.

A capability is known when it is in the catalog or advertised by at least one
provider (the same union rule as ``CapabilityStatsRepository`` and
``CapabilityOverviewRepository``). Optional ``location``/``status`` filters narrow
the provider advertisements that contribute to each row, matching
``/capabilities`` discovery; catalog capabilities remain in the feed even when no
provider matches (``provider_count`` 0). With no filters, each row's provider set
and health counts are exactly what ``CapabilityOverviewRepository`` reports for
that operation, so the two views cannot drift.

Provider ids and advertised versions are sorted and deduplicated for a wire shape
that is byte-for-byte identical across the in-memory and SQLite stores regardless
of how a future registry adapter orders them. The catalog has no registration
timestamp, so items are ordered ascending by ``operation_id``; ``total`` counts
every capability in scope before the ``limit`` page is applied. Bounds/type
validation happens at the router (shared 422 envelope).

Mirrors ``frontend/src/types/capabilityFeed.ts`` contracts.
"""

from __future__ import annotations

from ..catalog import OPERATION_CATALOG
from ..schemas.capability_feed import CapabilityFeed, CapabilityFeedItem
from ..schemas.common import utcnow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .providers import ProviderRepository


class CapabilityFeedRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        providers: ProviderRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.providers = providers

    def feed(
        self,
        *,
        location: str | None = None,
        status: str | None = None,
        limit: int = 50,
    ) -> CapabilityFeed:
        """Build the deterministic capability feed, optionally filtered.

        ``location``/``status`` narrow the provider advertisements that contribute
        to each row. ``total`` counts every capability in scope before the
        ``limit`` page is applied.
        """
        catalog = {spec.id: spec for spec in OPERATION_CATALOG.operations}

        # operation id -> accumulated advertisement detail from matching providers.
        provider_ids: dict[str, set[str]] = {}
        versions: dict[str, set[str]] = {}
        status_counts: dict[str, dict[str, int]] = {}

        for provider in self.providers.list():
            if location is not None and provider.location != location:
                continue
            if status is not None and provider.status != status:
                continue
            for capability in provider.capabilities:
                operation = capability.operation_id
                provider_ids.setdefault(operation, set()).add(provider.id)
                versions.setdefault(operation, set()).update(capability.schema_versions)
                counts = status_counts.setdefault(
                    operation, {"available": 0, "degraded": 0, "unavailable": 0}
                )
                counts[provider.status] += 1

        known = set(catalog) | set(provider_ids)

        items: list[CapabilityFeedItem] = []
        for operation in known:
            spec = catalog.get(operation)
            op_provider_ids = sorted(provider_ids.get(operation, set()))
            op_versions = sorted(versions.get(operation, set()))
            counts = status_counts.get(
                operation, {"available": 0, "degraded": 0, "unavailable": 0}
            )
            items.append(
                CapabilityFeedItem(
                    operation_id=operation,
                    in_catalog=spec is not None,
                    catalog_title=spec.title if spec else None,
                    catalog_version=spec.schema_version if spec else None,
                    provider_ids=op_provider_ids,
                    provider_count=len(op_provider_ids),
                    advertised_versions=op_versions,
                    available=counts["available"],
                    degraded=counts["degraded"],
                    unavailable=counts["unavailable"],
                    schema_match=bool(spec and spec.schema_version in op_versions),
                )
            )

        items.sort(key=lambda item: item.operation_id)

        return CapabilityFeed(
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["CapabilityFeedRepository"]
