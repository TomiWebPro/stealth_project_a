"""Authoritative capability-catalog statistics contracts.

``GET /capabilities`` discovers providers by operation and
``GET /capabilities/{id}/overview`` describes one capability, but neither reports
the shape of the whole capability catalog: how many distinct capabilities exist,
how many are backed by the versioned operation catalog vs. advertised only by a
provider, how many providers serve them and whether advertised schema versions
agree with the catalog. This snapshot fills that gap.

Everything is computed fresh from the authoritative provider store and versioned
``OPERATION_CATALOG`` on every call: there is no second index to drift and
removing the router leaves no collection behind. A capability is *known* when it
is in the catalog or advertised by at least one provider (the same rule as the
single-capability overview), so the counts partition the union. ``by_status`` and
``by_location`` count provider-to-capability advertisements and are zero-filled
over the canonical provider value orders, reusing the canonical stats contracts
from ``provider_stats`` so the views cannot disagree.

Mirrored in ``frontend/src/types/capabilityStats.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .provider_stats import ProviderLocationCount, ProviderStatusCount


class CapabilityStats(ContractModel):
    """Capability-catalog metrics derived from authoritative stores.

    ``total`` is the size of the catalog/provider-advertised union and splits as
    ``in_catalog + provider_only`` and also as ``advertised + unadvertised``.
    Catalog capabilities further split as
    ``schema_aligned + schema_drifted + unadvertised``. ``by_status`` and
    ``by_location`` are zero-filled over every canonical provider value and sum to
    the total number of provider-to-capability advertisements.
    """

    total: int = Field(ge=0)
    in_catalog: int = Field(ge=0)
    provider_only: int = Field(ge=0)
    advertised: int = Field(ge=0)
    unadvertised: int = Field(ge=0)
    schema_aligned: int = Field(ge=0)
    schema_drifted: int = Field(ge=0)
    by_status: list[ProviderStatusCount] = Field(default_factory=list)
    by_location: list[ProviderLocationCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["CapabilityStats"]
