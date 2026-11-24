"""Authoritative workspace publish-board contracts.

``GET /publishes/feed`` gives a newest-first stream of published deliverables and
``GET /publishes/{asset_id}/overview`` gives one publication's identity, project
context and whole-scope publish counts. A management table needs the per-publication
view of *every* publication in one bounded page; requesting those views one by one
would be an N+1 round-trip risk and could read them at different times. This
snapshot fills that gap: one filterable, newest-first page of per-publication rows,
each reusing the canonical single-publish overview derivation so the board cannot
drift from ``/publishes/{asset_id}/overview``.

Everything is computed fresh from the authoritative ``ASSETS`` store on every call:
there is no second index to maintain and removing the router leaves no collection
behind. ``total`` and the zero-filled ``by_type`` breakdown describe the whole
filtered scope and are never bounded by ``limit``; only ``publishes`` is a bounded
page. ``by_type`` buckets published assets by their canonical ``AssetType`` over
the same ``AssetTypeCount`` wire shape ``/assets/stats`` uses.

Mirrors ``frontend/src/types/workspacePublishes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .asset import AssetType
from .asset_stats import AssetTypeCount
from .common import ContractModel, Timestamp
from .publish_overview import PublishOverviewCounts


class WorkspacePublishRow(ContractModel):
    """One published deliverable in the workspace board, derived from authoritative stores."""

    asset_id: UUID
    asset_name: str
    asset_type: AssetType
    project_id: UUID
    project_name: str
    version: int = Field(ge=1)
    size_bytes: int = Field(ge=0)
    published_at: Timestamp
    counts: PublishOverviewCounts


class WorkspacePublishBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-publication snapshots.

    ``total`` and ``by_type`` describe the whole filtered scope (after the optional
    type/project filters) and agree with ``/publishes/stats`` for the unfiltered
    scope; only ``publishes`` is narrowed by ``limit``. The breakdown is zero-filled
    over the canonical asset-type order.
    """

    publishes: list[WorkspacePublishRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_type: list[AssetTypeCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspacePublishBoard", "WorkspacePublishRow"]
