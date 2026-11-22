"""Authoritative provider-domain overview contracts.

The Providers screen needs one compact snapshot for a "provider fleet" dashboard
card: the whole-scope health/location/coverage metrics ``GET /providers/stats``
computes together with a bounded page from the deterministic ``GET /providers/feed``
view of the registry. Requesting those separately would mean two round trips and a
chance of reading them at different times; deriving the combined view on the
backend — where the provider registry is authoritative — keeps every client
reading the same numbers.

Everything is computed fresh from the authoritative provider store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts and breakdowns describe the whole filtered scope and are never
bounded by ``limit``; only ``providers`` is a bounded deterministic page in the
same ascending ``(name, provider_id)`` order as ``/providers/feed``. Optional
``location``/``status`` filters narrow the entire snapshot identically to the
stats and feed derivations (an invalid filter value uses the shared 422 envelope).

Mirrored in ``frontend/src/types/providerDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .provider_feed import ProviderFeedItem
from .provider_stats import (
    ProviderLocationCount,
    ProviderOperationStat,
    ProviderStatusCount,
)


class ProviderDomainOverviewCounts(ContractModel):
    """Whole-scope provider-fleet totals derived from the authoritative store."""

    total_providers: int = Field(ge=0)
    available: int = Field(ge=0)
    degraded: int = Field(ge=0)
    unavailable: int = Field(ge=0)
    total_capabilities: int = Field(ge=0)
    unique_operations: int = Field(ge=0)


class ProviderDomainOverview(ContractModel):
    """A provider-fleet dashboard snapshot from the authoritative store.

    ``counts``, ``by_status``, ``by_location`` and ``by_operation`` describe the
    whole filtered scope and agree with ``GET /providers/stats``; ``providers`` is
    a bounded deterministic page from ``GET /providers/feed``.
    """

    counts: ProviderDomainOverviewCounts
    by_status: list[ProviderStatusCount] = Field(default_factory=list)
    by_location: list[ProviderLocationCount] = Field(default_factory=list)
    by_operation: list[ProviderOperationStat] = Field(default_factory=list)
    providers: list[ProviderFeedItem] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "ProviderDomainOverview",
    "ProviderDomainOverviewCounts",
]
