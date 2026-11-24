"""Authoritative workspace publish-board repository.

The board reuses the canonical single-publication derivation so it cannot drift:
``PublishOverviewRepository.overview`` supplies each row's identity, project
context and whole-scope publish counts, reading the same authoritative ``ASSETS``
store this repository pages over. The zero-filled type breakdown uses the same
canonical ``AssetType`` literal and ``AssetTypeCount`` type as
``AssetStatsRepository`` so the buckets are deterministic and match the asset
domain. Receipt validity reuses ``publish_stats._parse_receipt``, so the board can
never disagree with ``/publishes/feed`` or ``/publishes/stats``. All reads are
fresh on every call — there is no second index to maintain and removing the router
leaves no collection behind.

Only live (non-deleted) assets with a well-formed receipt contribute. Publications
are ordered by descending ``(published_at, asset_id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled type breakdown count the whole filtered scope before the ``limit``
page. The optional filters and ``limit`` bound are validated at the router (shared
422 envelope); an unknown ``project_id`` raises ``NotFoundError`` for the shared
404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.asset import Asset, AssetType
from ..schemas.asset_stats import AssetTypeCount
from ..schemas.common import utcnow
from ..schemas.workspace_publishes import (
    WorkspacePublishBoard,
    WorkspacePublishRow,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository
from .publish_overview import PublishOverviewRepository
from .publish_stats import _parse_receipt

_TYPES = get_args(AssetType)


class WorkspacePublishesRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        publish_overview: PublishOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.publish_overview = publish_overview

    def board(
        self,
        *,
        asset_type: AssetType | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspacePublishBoard:
        """Build a fresh, per-publication snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        candidates: list[tuple[Asset, object]] = []
        for asset in self._load_all(Collections.ASSETS, Asset):
            if asset.status == "deleted":
                continue
            parsed = _parse_receipt(asset.metadata.get("publish_receipt"))
            if parsed is None:
                continue
            if asset_type is not None and asset.type != asset_type:
                continue
            if project_id is not None and asset.project_id != project_id:
                continue
            candidates.append((asset, parsed[2]))

        candidates.sort(
            key=lambda pair: (pair[1], str(pair[0].id)),
            reverse=True,
        )

        type_counts = Counter(asset.type for asset, _ in candidates)
        by_type = [
            AssetTypeCount(type=current, count=type_counts.get(current, 0))
            for current in _TYPES
        ]

        rows: list[WorkspacePublishRow] = []
        for asset, _ in candidates[:limit]:
            # Reuse the canonical single-publication derivation so each row agrees
            # with GET /publishes/{asset_id}/overview; its whole-project counts are
            # shared with /publishes/stats. recent_limit=0 avoids materialising the
            # sibling page (which is not part of a board row).
            overview = self.publish_overview.overview(asset.id, recent_limit=0)
            rows.append(
                WorkspacePublishRow(
                    asset_id=overview.asset_id,
                    asset_name=overview.asset_name,
                    asset_type=overview.asset_type,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    version=overview.version,
                    size_bytes=overview.size_bytes,
                    published_at=overview.published_at,
                    counts=overview.counts,
                )
            )

        return WorkspacePublishBoard(
            publishes=rows,
            total=len(candidates),
            by_type=by_type,
            generated_at=self.clock(),
        )


__all__ = ["WorkspacePublishesRepository"]
