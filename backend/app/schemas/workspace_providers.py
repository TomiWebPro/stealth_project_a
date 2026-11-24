"""Authoritative workspace provider-board contracts.

``GET /providers/feed`` gives a deterministic page of provider cards and
``GET /providers/{provider_id}/overview`` gives one provider's identity, advertised
operations and catalog coverage. A Providers management table needs the per-provider
view of *every* registered runtime in one bounded page; requesting those views one
by one would be an N+1 round-trip risk and could read them at different times. This
snapshot fills that gap: one filterable page of per-provider rows, each reusing the
canonical single-provider overview derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative ``PROVIDERS`` collection on
every call: there is no second index to maintain and removing the router leaves no
collection behind. ``total`` and the zero-filled ``by_status``/``by_location``
breakdowns describe the whole filtered scope and are never bounded by ``limit``;
only ``providers`` is a bounded page. The breakdowns are zero-filled over the
canonical ``ProviderStatus``/``ProviderLocation`` literals using the same
``ProviderStatusCount``/``ProviderLocationCount`` wire shapes ``/providers/stats``
uses, so they agree with that snapshot.

Mirrors ``frontend/src/types/workspaceProviders.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .provider import ProviderLocation, ProviderStatus
from .provider_overview import ProviderOverviewCounts
from .provider_stats import ProviderLocationCount, ProviderStatusCount


class WorkspaceProviderRow(ContractModel):
    """One provider in the workspace board, derived from authoritative stores."""

    provider_id: NonEmptyStr
    name: NonEmptyStr
    location: ProviderLocation
    status: ProviderStatus
    operation_ids: list[NonEmptyStr] = Field(default_factory=list)
    counts: ProviderOverviewCounts


class WorkspaceProviderBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-provider snapshots.

    ``total``, ``by_status`` and ``by_location`` describe the whole filtered scope
    (after the optional location/status filters) and agree with ``/providers/stats``
    for the same scope; only ``providers`` is narrowed by ``limit``. Both
    breakdowns are zero-filled over every canonical provider status/location.
    """

    providers: list[WorkspaceProviderRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_status: list[ProviderStatusCount] = Field(default_factory=list)
    by_location: list[ProviderLocationCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceProviderBoard", "WorkspaceProviderRow"]
