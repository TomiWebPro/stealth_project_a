"""Authoritative asset calendar contracts.

The asset feed (``schemas/asset_feed``) and asset stats (``schemas/asset_stats``)
expose assets newest-first and as aggregates, but neither groups them into
calendar days — the shape a heatmap or "daily asset activity" panel needs. This
snapshot fills that gap: assets are bucketed by their UTC calendar day, each day
carrying a zero-filled per-type breakdown, plus whole-scope totals and
newest-asset recency.

Everything is derived fresh from the same authoritative asset derivation as
``GET /assets/feed`` on every call (no second index to drift; removing the router
leaves no collection behind). Soft-deleted assets are excluded, matching the feed
and the inventory stats. Only days that actually contain assets are returned —
a client can map them onto a calendar grid where absent days have zero activity —
and they are ordered newest-first by ISO date so the page is deterministic across
the in-memory and SQLite adapters. ``total`` (active days), ``total_assets`` and
``by_type`` describe the whole filtered scope before the ``limit`` page.

Mirrors ``frontend/src/types/assetCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .asset_stats import AssetTypeCount
from .common import ContractModel, Timestamp


class AssetCalendarDay(ContractModel):
    """Assets recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_type: list[AssetTypeCount] = Field(default_factory=list)


class AssetCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope asset totals.

    ``total`` is the number of distinct active days and ``total_assets`` the
    number of assets in scope, both before the ``limit`` page. ``by_type`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_asset_at`` is ``None`` when there are no assets in scope.
    """

    days: list[AssetCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_assets: int = Field(ge=0)
    by_type: list[AssetTypeCount] = Field(default_factory=list)
    newest_asset_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["AssetCalendar", "AssetCalendarDay"]
