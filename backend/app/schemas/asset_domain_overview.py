"""Authoritative asset-domain overview contracts.

The asset browser needs one compact snapshot for an "inventory" dashboard card:
whole-scope asset/byte/version totals, the same zero-filled type/status breakdowns
``GET /assets/stats`` computes, and a few newest assets from ``GET /assets/feed``.
Requesting those separately would mean two round trips and a chance of reading
them at different times; deriving the combined view on the backend — where assets
are authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative asset store on every call:
there is no second index to drift and removing the router leaves no collection
behind. Soft-deleted assets are excluded from every field (matching ``/assets``,
``/assets/stats`` and ``/assets/feed``). The counts, breakdowns and recency describe
the whole filtered scope and are never bounded by ``recent_limit``; only
``recent_assets`` is a bounded newest-first page. ``newest_asset_at`` is ``None``
when the scope holds no live assets. An optional ``project_id`` narrows the entire
snapshot to one project.

Mirrored in ``frontend/src/types/assetDomainOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .asset_feed import AssetFeedItem
from .asset_stats import AssetStatusCount, AssetTypeCount
from .common import ContractModel, Timestamp


class AssetDomainOverviewCounts(ContractModel):
    """Whole-scope inventory totals derived from the authoritative asset store."""

    total: int = Field(ge=0)
    total_size_bytes: int = Field(ge=0)
    total_versions: int = Field(ge=0)


class AssetDomainOverview(ContractModel):
    """An asset-domain dashboard snapshot from the authoritative asset store.

    ``counts``, ``by_type``, ``by_status`` and ``newest_asset_at`` describe the whole
    filtered scope and agree with ``GET /assets/stats``; ``recent_assets`` is a
    bounded newest-first page from ``GET /assets/feed``.
    """

    counts: AssetDomainOverviewCounts
    by_type: list[AssetTypeCount] = Field(default_factory=list)
    by_status: list[AssetStatusCount] = Field(default_factory=list)
    recent_assets: list[AssetFeedItem] = Field(default_factory=list)
    newest_asset_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "AssetDomainOverview",
    "AssetDomainOverviewCounts",
]
