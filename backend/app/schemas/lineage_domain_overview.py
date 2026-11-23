"""Authoritative lineage-domain overview contracts.

The asset/lineage screens need one compact snapshot for a "lineage" dashboard
card: the whole-scope relationship/linked-asset counts and the zero-filled
relationship-type and per-project breakdowns ``GET /lineage/stats`` computes,
the newest-link recency signal, and a few newest relationships from
``GET /lineage/feed``. Requesting those separately would mean two round trips
and a chance of reading them at different times; deriving the combined view on
the backend — where ``ASSET_RELATIONSHIPS`` is authoritative — keeps every
client reading the same numbers.

Everything is computed fresh from the same authoritative relationship/asset
stores the stats and feed views read (no second index), so removing the router
leaves no collection behind. The counts, breakdowns and recency describe the
whole filtered scope and are never bounded by ``recent_limit``; only
``recent_relationships`` is a bounded newest-first page. ``newest_relationship_at``
is ``None`` when the scope holds no live relationship. An optional
``project_id`` narrows the entire snapshot to one project (an unknown project
uses the shared 404 envelope).

Mirrored in ``frontend/src/types/lineageDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .lineage_feed import LineageFeedItem
from .lineage_stats import LineageProjectCount, LineageTypeCount


class LineageDomainOverviewCounts(ContractModel):
    """Whole-scope lineage totals derived from the authoritative relationship store."""

    total_relationships: int = Field(ge=0)
    total_linked_assets: int = Field(ge=0)


class LineageDomainOverview(ContractModel):
    """A lineage-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_type``, ``by_project`` and ``newest_relationship_at``
    describe the whole filtered scope and agree with ``GET /lineage/stats``;
    ``recent_relationships`` is a bounded newest-first page from
    ``GET /lineage/feed``.
    """

    counts: LineageDomainOverviewCounts
    by_type: list[LineageTypeCount] = Field(default_factory=list)
    by_project: list[LineageProjectCount] = Field(default_factory=list)
    recent_relationships: list[LineageFeedItem] = Field(default_factory=list)
    newest_relationship_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "LineageDomainOverview",
    "LineageDomainOverviewCounts",
]
