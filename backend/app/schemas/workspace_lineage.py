"""Authoritative workspace lineage-board contracts.

``GET /lineage/feed`` gives a newest-first stream of typed asset relationships and
``GET /lineage/{relationship_id}/overview`` gives one link's endpoints, context and
whole-source-asset activity. A management table needs the per-relationship view of
*every* link in one bounded page; requesting those views one by one would be an N+1
round-trip risk and could read them at different times. This snapshot fills that
gap: one filterable, newest-first page of per-relationship rows, each reusing the
canonical single-relationship overview derivation so the board cannot drift from
it.

Everything is computed fresh from the authoritative ``ASSET_RELATIONSHIPS`` store
on every call: there is no second index to maintain and removing the router leaves
no collection behind. ``total`` and the ``by_type`` breakdown describe the whole
filtered scope and are never bounded by ``limit``; only ``relationships`` is a
bounded page. ``by_type`` is zero-filled over every canonical relationship type
using the same ``LineageTypeCount`` wire shape ``/lineage/stats`` uses, so the
breakdown agrees with that snapshot. Links from soft-deleted/unknown source assets
are excluded (matching ``/lineage/feed`` and ``/lineage/stats``).

Mirrors ``frontend/src/types/workspaceLineage.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .asset import AssetType, RelationshipType
from .common import ContractModel, Timestamp
from .lineage_overview import LineageOverviewCounts
from .lineage_stats import LineageTypeCount


class WorkspaceLineageRow(ContractModel):
    """One typed asset relationship in the workspace board, derived from authoritative stores."""

    id: UUID
    from_asset_id: UUID
    to_asset_id: UUID
    from_asset_name: str
    to_asset_name: str
    from_asset_type: AssetType
    to_asset_type: AssetType | None = None
    project_id: UUID
    project_name: str
    type: RelationshipType
    created_at: Timestamp
    counts: LineageOverviewCounts


class WorkspaceLineageBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-relationship snapshots.

    ``total`` and ``by_type`` describe the whole filtered scope (after the optional
    project filter) and agree with ``/lineage/stats`` for the same scope; only
    ``relationships`` is narrowed by ``limit``. The breakdown is zero-filled over
    every canonical relationship type.
    """

    relationships: list[WorkspaceLineageRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_type: list[LineageTypeCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceLineageBoard", "WorkspaceLineageRow"]
