"""Authoritative workspace version-board repository.

The board reuses the canonical single-version derivation so it cannot drift:
``VersionOverviewRepository.overview`` supplies each row's identity, parent
asset/project context, currency flag and whole-asset version activity, reading
the same authoritative ``ASSET_VERSIONS`` store this repository pages over. The
``by_version`` breakdown uses the same ``VersionNumberCount`` wire shape as
``VersionStatsRepository`` so the buckets match ``/versions/stats``. All reads are
fresh on every call — there is no second index to maintain and removing the
router leaves no collection behind.

A version record carries no project id or lifecycle status, so it is attributed
to its asset. Versions whose asset is soft-deleted or unknown are excluded
(matching ``/versions/feed`` and ``/versions/stats``), keeping the board
consistent with the aggregate snapshot. Records are ordered by descending
``(created_at, asset_id, version)`` for a deterministic newest-first page across
the in-memory and SQLite adapters. ``total`` and the ``by_version`` breakdown
count the whole filtered scope before the ``limit`` page. The optional
``project_id`` filter and ``limit`` bound are validated at the router (shared
422 envelope); an unknown ``project_id`` raises ``NotFoundError`` for the shared
404 envelope.
"""

from __future__ import annotations

from collections import Counter
from uuid import UUID

from ..schemas.asset import Asset, AssetVersion
from ..schemas.common import utcnow
from ..schemas.version_stats import VersionNumberCount
from ..schemas.workspace_versions import WorkspaceVersionBoard, WorkspaceVersionRow
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository
from .version_overview import VersionOverviewRepository


class WorkspaceVersionsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        version_overview: VersionOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.version_overview = version_overview

    def board(
        self,
        *,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceVersionBoard:
        """Build a fresh, per-version snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        # Attribute each version to its live asset; versions of soft-deleted or
        # unknown assets are excluded (same rule as /versions/feed and stats).
        assets_by_id: dict[UUID, Asset] = {
            asset.id: asset
            for asset in self._load_all(Collections.ASSETS, Asset)
            if asset.status != "deleted"
        }
        versions = [
            version
            for version in self._load_all(Collections.ASSET_VERSIONS, AssetVersion)
            if version.asset_id in assets_by_id
            and (
                project_id is None
                or assets_by_id[version.asset_id].project_id == project_id
            )
        ]
        versions.sort(
            key=lambda version: (
                version.created_at,
                str(version.asset_id),
                version.version,
            ),
            reverse=True,
        )

        version_counts = Counter(version.version for version in versions)
        by_version = [
            VersionNumberCount(version=number, count=version_counts.get(number, 0))
            for number in sorted(version_counts)
        ]

        rows: list[WorkspaceVersionRow] = []
        for version in versions[:limit]:
            # Reuse the canonical single-version derivation so each row agrees
            # with GET /assets/{asset_id}/versions/{version}/overview. The
            # overview's own generated_at and recent_versions page are not part
            # of a board row, so recent_limit=0 avoids materialising siblings.
            overview = self.version_overview.overview(
                version.asset_id, version.version, recent_limit=0
            )
            rows.append(
                WorkspaceVersionRow(
                    asset_id=overview.asset_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    asset_name=overview.asset_name,
                    asset_type=overview.asset_type,
                    version=overview.version,
                    created_by=overview.created_by,
                    created_at=overview.created_at,
                    is_latest=overview.is_latest,
                    counts=overview.counts,
                )
            )

        return WorkspaceVersionBoard(
            versions=rows,
            total=len(versions),
            by_version=by_version,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceVersionsRepository"]
