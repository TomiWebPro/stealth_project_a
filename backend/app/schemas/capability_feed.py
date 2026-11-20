"""Authoritative capability feed contracts.

``GET /capabilities`` discovers providers by operation and
``GET /capabilities/{id}/overview`` describes one capability, but neither offers a
bounded, browsable list of the whole capability catalog together with the
providers that serve it. ``GET /capabilities/feed`` fills that gap: a bounded,
deterministic page of capabilities derived fresh from the same authoritative
provider store and versioned ``OPERATION_CATALOG`` that back ``/capabilities``,
``/capabilities/stats`` and ``/capabilities/{id}/overview`` — there is no second
index to drift and removing the router leaves no collection behind.

A capability is *known* when it is in the catalog or advertised by at least one
provider (the same union rule as ``/capabilities/stats``). Optional ``location``
and ``status`` filters narrow the provider advertisements that contribute to each
row (matching ``/capabilities`` discovery): catalog capabilities stay in the feed
even when no provider matches, in which case ``provider_count`` is 0. With no
filters, each row's provider set and health counts are exactly what
``/capabilities/{id}/overview`` reports.

The catalog has no registration timestamp, so items are ordered deterministically
ascending by ``operation_id``; ``total`` counts every capability in scope before
the ``limit`` page is applied. Invalid filters or ``limit`` use the shared 422
envelope at the router.

Mirrored in ``frontend/src/types/capabilityFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, SemVer, Timestamp


class CapabilityFeedItem(ContractModel):
    """One capability projected from the catalog/provider-advertisement union."""

    operation_id: NonEmptyStr
    in_catalog: bool
    catalog_title: NonEmptyStr | None = None
    catalog_version: SemVer | None = None
    provider_ids: list[str] = Field(default_factory=list)
    provider_count: int = Field(ge=0)
    advertised_versions: list[SemVer] = Field(default_factory=list)
    available: int = Field(ge=0)
    degraded: int = Field(ge=0)
    unavailable: int = Field(ge=0)
    schema_match: bool


class CapabilityFeed(ContractModel):
    """A bounded, deterministic page of capabilities with a whole-scope total.

    ``total`` counts every capability in scope before paging. ``items`` holds at
    most ``limit`` entries in ascending ``operation_id`` order.
    """

    items: list[CapabilityFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "CapabilityFeed",
    "CapabilityFeedItem",
]
