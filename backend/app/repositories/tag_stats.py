"""Authoritative tag statistics repository.

The snapshot is derived from the ``ASSETS`` collection — the same authoritative
store ``TagRepository`` facets and ``AssetFeedRepository`` projects — so it can
never drift from what actually exists. There is no second index and removing the
router leaves no collection behind.

Deleted assets are excluded and a tag repeated on one asset is counted once
(exact, case-sensitive matching), matching ``GET /tags``. ``by_project`` is
sorted by descending assignment count then project id so the wire shape is
byte-for-byte identical across the in-memory and SQLite stores. An unknown
``project_id`` raises ``NotFoundError`` so the shared 404 envelope is used,
matching the other project-scoped routers.

Mirrors ``frontend/src/types/tagStats.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.common import utcnow
from ..schemas.tag_stats import TagProjectCount, TagStats
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository


class TagStatsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects

    def stats(self, *, project_id: UUID | None = None) -> TagStats:
        """Build fresh tag-index metrics, optionally scoped to one project."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        tagged_per_project: dict[UUID, int] = {}
        counts_per_project: dict[UUID, Counter[str]] = {}
        for asset in self._load_all(Collections.ASSETS, Asset):
            if asset.status == "deleted":
                continue
            if project_id is not None and asset.project_id != project_id:
                continue
            tags = {tag for tag in asset.tags if tag}
            if not tags:
                continue
            tagged_per_project[asset.project_id] = (
                tagged_per_project.get(asset.project_id, 0) + 1
            )
            counts = counts_per_project.setdefault(asset.project_id, Counter())
            for tag in tags:
                counts[tag] += 1

        # Aggregate per-project counters into workspace-wide facet counts. An
        # asset belongs to exactly one project, so this equals the count behind
        # GET /tags for every tag (no asset is counted twice).
        facet_counts: Counter[str] = Counter()
        for counts in counts_per_project.values():
            facet_counts.update(counts)

        total_tags = len(facet_counts)
        total_assignments = sum(facet_counts.values())
        tagged_assets = sum(tagged_per_project.values())
        average = round(total_assignments / tagged_assets, 3) if tagged_assets else 0.0

        ranked = sorted(
            facet_counts.items(),
            key=lambda item: (-item[1], item[0].casefold(), item[0]),
        )
        most_used_tag = ranked[0][0] if ranked else None
        most_used_count = ranked[0][1] if ranked else 0

        by_project = [
            TagProjectCount(
                project_id=project,
                tags=len(counts_per_project[project]),
                tagged_assets=tagged,
                assignments=sum(counts_per_project[project].values()),
            )
            for project, tagged in tagged_per_project.items()
        ]
        by_project.sort(key=lambda entry: (-entry.assignments, str(entry.project_id)))

        return TagStats(
            total_tags=total_tags,
            tagged_assets=tagged_assets,
            total_assignments=total_assignments,
            average_tags_per_asset=average,
            most_used_tag=most_used_tag,
            most_used_count=most_used_count,
            by_project=by_project,
            generated_at=self.clock(),
        )


__all__ = ["TagStatsRepository"]
