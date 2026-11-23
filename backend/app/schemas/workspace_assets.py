"""Authoritative workspace asset-board contracts.

``GET /assets/feed`` gives a newest-first stream of assets and
``GET /assets/{id}/overview`` gives one asset's identity/counts. A management
table needs the per-asset view of *every* live asset in one bounded page;
requesting those views one by one would be an N+1 round-trip risk and could read
them at different times. This snapshot fills that gap: one filterable,
newest-first page of per-asset rows, each reusing the canonical single-asset
overview derivation so the board cannot drift from ``/assets/{id}/overview``.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. Soft-deleted assets are excluded from the rows and the breakdowns
(matching ``/assets`` and ``/assets/stats``). ``total`` and the zero-filled
``by_type``/``by_status`` breakdowns describe the whole filtered scope and are
never bounded by ``limit``; only ``assets`` is a bounded page.

Mirrors ``frontend/src/types/workspaceAssets.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .asset import AssetStatus, AssetType
from .asset_overview import AssetOverviewCounts
from .asset_stats import AssetStatusCount, AssetTypeCount
from .common import ContractModel, NonEmptyStr, Timestamp


class WorkspaceAssetRow(ContractModel):
    """One live asset in the workspace board, derived from the authoritative stores."""

    asset_id: UUID
    asset_name: NonEmptyStr
    asset_type: AssetType
    status: AssetStatus
    version: int = Field(ge=1)
    project_id: UUID
    project_name: NonEmptyStr
    created_at: Timestamp
    published: bool
    counts: AssetOverviewCounts


class WorkspaceAssetBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-asset snapshots.

    ``total``, ``by_type`` and ``by_status`` describe the whole filtered scope
    (after the optional type/status/project filters) and agree with
    ``/assets/stats`` for the unfiltered scope; only ``assets`` is narrowed by
    ``limit``. The breakdowns are zero-filled over the canonical asset type and
    status orders.
    """

    assets: list[WorkspaceAssetRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_type: list[AssetTypeCount] = Field(default_factory=list)
    by_status: list[AssetStatusCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceAssetBoard", "WorkspaceAssetRow"]
