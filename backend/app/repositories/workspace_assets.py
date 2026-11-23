"""Authoritative workspace asset-board repository.

The board reuses the canonical single-asset derivation so it cannot drift:
``AssetOverviewRepository.overview`` supplies each row's identity, `published`
flag and cross-domain counts, reading the same authoritative stores this
repository pages over. The zero-filled type/status breakdowns use the same
canonical ``AssetType``/``AssetStatus`` literals as ``AssetStatsRepository`` so
the unfiltered board agrees with ``/assets/stats``. All reads are fresh on every
call — there is no second index to maintain and removing the router leaves no
collection behind.

Live assets are ordered by descending ``(created_at, id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled breakdowns count the whole filtered scope before the ``limit``
page. The optional filters and ``limit`` bound are validated at the router
(shared 422 envelope); an unknown ``project_id`` raises ``NotFoundError`` for
the shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.asset import Asset, AssetStatus, AssetType
from ..schemas.asset_stats import AssetStatusCount, AssetTypeCount
from ..schemas.common import utcnow
from ..schemas.workspace_assets import WorkspaceAssetBoard, WorkspaceAssetRow
from ..storage.base import Collections, DocumentStore
from .asset_overview import AssetOverviewRepository
from .base import BaseRepository
from .projects import ProjectRepository

_TYPES = get_args(AssetType)
_STATUSES = get_args(AssetStatus)


class WorkspaceAssetsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        asset_overview: AssetOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.asset_overview = asset_overview

    def board(
        self,
        *,
        asset_type: AssetType | None = None,
        status: AssetStatus | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceAssetBoard:
        """Build a fresh, per-asset snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        live = [
            asset
            for asset in self._load_all(Collections.ASSETS, Asset)
            if asset.status != "deleted"
            and (project_id is None or asset.project_id == project_id)
            and (asset_type is None or asset.type == asset_type)
            and (status is None or asset.status == status)
        ]
        live.sort(key=lambda asset: (asset.created_at, str(asset.id)), reverse=True)

        type_counts = Counter(asset.type for asset in live)
        status_counts = Counter(asset.status for asset in live)
        by_type = [
            AssetTypeCount(type=current, count=type_counts.get(current, 0))
            for current in _TYPES
        ]
        by_status = [
            AssetStatusCount(status=current, count=status_counts.get(current, 0))
            for current in _STATUSES
        ]

        rows: list[WorkspaceAssetRow] = []
        for asset in live[:limit]:
            # Reuse the canonical single-asset derivation so each row agrees with
            # GET /assets/{id}/overview; its recent versions are not part of a
            # board row, so no per-row version page is requested.
            overview = self.asset_overview.overview(asset.id, recent_limit=0)
            rows.append(
                WorkspaceAssetRow(
                    asset_id=overview.asset_id,
                    asset_name=overview.asset_name,
                    asset_type=overview.asset_type,
                    status=overview.status,
                    version=overview.version,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    created_at=overview.created_at,
                    published=overview.published,
                    counts=overview.counts,
                )
            )

        return WorkspaceAssetBoard(
            assets=rows,
            total=len(live),
            by_type=by_type,
            by_status=by_status,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceAssetsRepository"]
