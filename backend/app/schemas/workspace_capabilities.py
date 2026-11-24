"""Authoritative workspace capability-board contracts.

``GET /capabilities/feed`` gives a deterministic page of capability cards and
``GET /capabilities/{operation_id}/overview`` gives one capability's catalog
binding, advertising providers and coverage counts. A capabilities management
table needs the per-capability view of *every* known operation in one bounded
page; requesting those views one by one would be an N+1 round-trip risk and could
read them at different times. This snapshot fills that gap: one filterable page
of per-capability rows, each reusing the canonical single-capability overview
derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative provider store and versioned
``OPERATION_CATALOG`` on every call: there is no second index to maintain and
removing the router leaves no collection behind. ``total`` counts every capability
in scope before the ``limit`` page, and the zero-filled ``by_status``/``by_location``
breakdowns reuse the canonical ``ProviderStatusCount``/``ProviderLocationCount``
wire shapes ``/capabilities/stats`` uses, so they agree with that snapshot for the
same optional ``location``/``status`` scope (those filters narrow the provider
advertisements that contribute to each row, matching ``/capabilities/feed``;
catalog capabilities remain in scope with zero advertisements).

Mirrors ``frontend/src/types/workspaceCapabilities.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.

The optional ``location``/``status`` filters narrow only the zero-filled
breakdowns; the capability list, each row's provider ids/counts and ``total`` stay
unfiltered so they agree with ``/capabilities/feed`` and
``/capabilities/{operation_id}/overview`` (the same precedent as ``org_id``
narrowing only ``by_role`` on the workspace user board).
"""

from __future__ import annotations

from pydantic import Field

from .capability_overview import CapabilityOverviewCounts
from .common import ContractModel, NonEmptyStr, SemVer, Timestamp
from .provider_stats import ProviderLocationCount, ProviderStatusCount


class WorkspaceCapabilityRow(ContractModel):
    """One capability in the workspace board, derived from authoritative stores."""

    operation_id: NonEmptyStr
    in_catalog: bool
    catalog_title: NonEmptyStr | None = None
    catalog_version: SemVer | None = None
    provider_ids: list[NonEmptyStr] = Field(default_factory=list)
    counts: CapabilityOverviewCounts


class WorkspaceCapabilityBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-capability snapshots.

    ``total`` counts every capability before paging and the zero-filled
    ``by_status``/``by_location`` breakdowns count provider-to-capability
    advertisements (not capabilities, matching ``/capabilities/stats``); the
    optional filters narrow only those breakdowns. Only ``capabilities`` is
    narrowed by ``limit``.
    """

    capabilities: list[WorkspaceCapabilityRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_status: list[ProviderStatusCount] = Field(default_factory=list)
    by_location: list[ProviderLocationCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceCapabilityBoard", "WorkspaceCapabilityRow"]
