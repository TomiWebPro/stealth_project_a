"""Authoritative workspace lineage-board repository.

The board reuses the canonical single-relationship derivation so it cannot drift:
``LineageOverviewRepository.overview`` supplies each row's endpoints, joined
asset/project context, canonical type and whole-source-asset activity, reading the
same authoritative ``ASSET_RELATIONSHIPS`` store this repository pages over. The
``by_type`` breakdown uses the same ``LineageTypeCount`` wire shape as
``LineageStatsRepository`` so the buckets match ``/lineage/stats``. All reads are
fresh on every call — there is no second index to maintain and removing the router
leaves no collection behind.

A relationship belongs to the project of its source (``from_asset_id``) asset.
Links from soft-deleted/unknown source assets are excluded (matching
``/lineage/feed`` and ``/lineage/stats``), keeping the board consistent with the
aggregate snapshot. Records are ordered by descending ``(created_at, id)`` for a
deterministic newest-first page across the in-memory and SQLite adapters. ``total``
and the ``by_type`` breakdown count the whole filtered scope before the ``limit``
page. The optional ``project_id`` filter and ``limit`` bound are validated at the
router (shared 422 envelope); an unknown ``project_id`` raises ``NotFoundError``
for the shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.asset import Asset, AssetRelationship, RelationshipType
from ..schemas.common import utcnow
from ..schemas.lineage_stats import LineageTypeCount
from ..schemas.workspace_lineage import WorkspaceLineageBoard, WorkspaceLineageRow
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .lineage_overview import LineageOverviewRepository
from .projects import ProjectRepository

_TYPES = tuple(get_args(RelationshipType))


class WorkspaceLineageRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        lineage_overview: LineageOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.lineage_overview = lineage_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceLineageBoard:
        """Build a fresh, per-relationship snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        # Attribute each link to the project of its live source asset. Links from
        # soft-deleted or unknown sources are excluded (same rule as /lineage/feed
        # and /lineage/stats).
        assets_by_id: dict[UUID, Asset] = {
            asset.id: asset
            for asset in self._load_all(Collections.ASSETS, Asset)
            if asset.status != "deleted"
        }
        relationships = [
            rel
            for rel in self._load_all(
                Collections.ASSET_RELATIONSHIPS, AssetRelationship
            )
            if rel.from_asset_id in assets_by_id
            and (
                project_id is None
                or assets_by_id[rel.from_asset_id].project_id == project_id
            )
        ]
        relationships.sort(
            key=lambda rel: (rel.created_at, str(rel.id)),
            reverse=True,
        )

        type_counts = Counter(rel.type for rel in relationships)
        by_type = [
            LineageTypeCount(type=rel_type, count=type_counts.get(rel_type, 0))
            for rel_type in _TYPES
        ]

        rows: list[WorkspaceLineageRow] = []
        for rel in relationships[:limit]:
            # Reuse the canonical single-relationship derivation so each row agrees
            # with GET /lineage/{relationship_id}/overview. The overview's own
            # generated_at and recent_relationships page are not part of a board
            # row, so recent_limit=0 avoids materialising siblings.
            overview = self.lineage_overview.overview(rel.id, recent_limit=0)
            rows.append(
                WorkspaceLineageRow(
                    id=overview.id,
                    from_asset_id=overview.from_asset_id,
                    to_asset_id=overview.to_asset_id,
                    from_asset_name=overview.from_asset_name,
                    to_asset_name=overview.to_asset_name,
                    from_asset_type=overview.from_asset_type,
                    to_asset_type=overview.to_asset_type,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    type=overview.type,
                    created_at=overview.created_at,
                    counts=overview.counts,
                )
            )

        return WorkspaceLineageBoard(
            relationships=rows,
            total=len(relationships),
            by_type=by_type,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceLineageRepository"]
