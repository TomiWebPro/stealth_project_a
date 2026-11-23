"""Authoritative extension-domain overview contracts.

The Extensions screen needs one compact snapshot for an extension-fleet dashboard
card: the whole-scope registry/installation metrics ``GET /extensions/stats``
computes together with a bounded page from the deterministic ``GET /extensions/feed``
view of installed extensions. Requesting those separately would mean two round
trips and a chance of reading them at different times; deriving the combined view
on the backend — where the extension stores are authoritative — keeps every client
reading the same numbers.

Everything is computed fresh from the authoritative extension stores on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts and breakdowns describe the whole filtered scope and are never
bounded by ``limit``; only ``extensions`` is a bounded deterministic page in the
same newest-first ``(installed_at, extension_id)`` order as ``/extensions/feed``.
Optional ``type``/``status`` filters narrow the entire snapshot identically to the
stats and feed derivations (an invalid filter value uses the shared 422 envelope).

Mirrored in ``frontend/src/types/extensionDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .extension_feed import ExtensionFeedItem
from .extension_stats import (
    ExtensionPermissionStat,
    ExtensionStatusCount,
    ExtensionTypeCount,
)


class ExtensionDomainOverviewCounts(ContractModel):
    """Whole-scope extension-fleet totals derived from the authoritative stores."""

    total_registered: int = Field(ge=0)
    total_installed: int = Field(ge=0)
    enabled: int = Field(ge=0)
    signed: int = Field(ge=0)
    verified: int = Field(ge=0)
    total_permissions: int = Field(ge=0)
    unique_permissions: int = Field(ge=0)
    total_capabilities: int = Field(ge=0)


class ExtensionDomainOverview(ContractModel):
    """An extension-fleet dashboard snapshot from the authoritative stores.

    ``counts``, ``by_type``, ``by_status`` and ``by_permission`` describe the whole
    filtered scope and agree with ``GET /extensions/stats``; ``extensions`` is a
    bounded deterministic page from ``GET /extensions/feed``.
    """

    counts: ExtensionDomainOverviewCounts
    by_type: list[ExtensionTypeCount] = Field(default_factory=list)
    by_status: list[ExtensionStatusCount] = Field(default_factory=list)
    by_permission: list[ExtensionPermissionStat] = Field(default_factory=list)
    extensions: list[ExtensionFeedItem] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "ExtensionDomainOverview",
    "ExtensionDomainOverviewCounts",
]
