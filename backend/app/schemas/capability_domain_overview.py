"""Authoritative capability-domain overview contracts.

The capabilities UX needs one compact snapshot describing the whole catalog:
the coverage counts ``GET /capabilities/stats`` computes, the same zero-filled
provider health/location breakdowns, and a few newest-first-sorted catalog rows
from ``GET /capabilities/feed``. Requesting those separately means two round
trips and a chance of reading them at different times; deriving the combined
view on the backend — where the versioned operation catalog and the provider
advertisements are authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative provider store and versioned
``OPERATION_CATALOG`` on every call: there is no second index to drift and
removing the router leaves no collection behind. The counts and breakdowns always
describe the whole filtered scope and are never bounded by ``limit``; only
``capabilities`` is a bounded ascending-operation-id page. Optional ``location``
and ``status`` filters narrow the contributing provider advertisements identically
in both source views (catalog capabilities remain even when no provider matches).

Mirrored in ``frontend/src/types/capabilityDomainOverview.ts`` — parity is
enforced by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .capability_feed import CapabilityFeedItem
from .common import ContractModel, Timestamp
from .provider_stats import ProviderLocationCount, ProviderStatusCount


class CapabilityDomainOverviewCounts(ContractModel):
    """Whole-scope capability-catalog totals derived from authoritative stores."""

    total: int = Field(ge=0)
    in_catalog: int = Field(ge=0)
    provider_only: int = Field(ge=0)
    advertised: int = Field(ge=0)
    unadvertised: int = Field(ge=0)
    schema_aligned: int = Field(ge=0)
    schema_drifted: int = Field(ge=0)


class CapabilityDomainOverview(ContractModel):
    """A capability-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_status`` and ``by_location`` describe the whole filtered
    scope and agree with ``GET /capabilities/stats``; ``capabilities`` is a bounded
    ascending-operation-id page from ``GET /capabilities/feed``.
    """

    counts: CapabilityDomainOverviewCounts
    by_status: list[ProviderStatusCount] = Field(default_factory=list)
    by_location: list[ProviderLocationCount] = Field(default_factory=list)
    capabilities: list[CapabilityFeedItem] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "CapabilityDomainOverview",
    "CapabilityDomainOverviewCounts",
]
