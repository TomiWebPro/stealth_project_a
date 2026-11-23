"""Authoritative workspace project-board repository.

The board reuses the canonical single-project derivations so it cannot drift:
``ProjectOverviewRepository.overview`` supplies each row's lifecycle/counts and
``WorkspaceHealthRepository.health(project_id=...)`` its readiness signal, both
of which read the same authoritative stores this repository pages over. All reads
are fresh on every call — there is no second index to maintain and removing the
router leaves no collection behind.

Projects are ordered by descending ``(created_at, id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled ``by_lifecycle`` breakdown count the whole filtered scope before the
``limit`` page. The optional ``status`` filter and the ``limit`` bound are
validated at the router (shared 422 envelope).
"""

from __future__ import annotations

from collections import Counter
from typing import get_args

from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.project_stats import ProjectLifecycle, ProjectLifecycleCount
from ..schemas.workspace_projects import WorkspaceProjectBoard, WorkspaceProjectRow
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .project_overview import ProjectOverviewRepository
from .projects import ProjectRepository
from .workspace_health import WorkspaceHealthRepository

_LIFECYCLES = get_args(ProjectLifecycle)


class WorkspaceProjectsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        project_overview: ProjectOverviewRepository,
        health: WorkspaceHealthRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.project_overview = project_overview
        self.health = health

    @staticmethod
    def _lifecycle(project: Project) -> ProjectLifecycle:
        return "archived" if project.archived else "active"

    def board(
        self,
        *,
        status: ProjectLifecycle | None = None,
        limit: int = 20,
    ) -> WorkspaceProjectBoard:
        """Build a fresh, per-project snapshot page from the authoritative stores."""
        all_projects = self._load_all(Collections.PROJECTS, Project)
        if status is not None:
            all_projects = [p for p in all_projects if self._lifecycle(p) == status]
        all_projects.sort(key=lambda p: (p.created_at, str(p.id)), reverse=True)

        total = len(all_projects)
        lifecycle_counts = Counter(self._lifecycle(project) for project in all_projects)
        by_lifecycle = [
            ProjectLifecycleCount(lifecycle=current, count=lifecycle_counts.get(current, 0))
            for current in _LIFECYCLES
        ]

        rows: list[WorkspaceProjectRow] = []
        for project in all_projects[:limit]:
            # Reuse the canonical derivations so each row agrees with its
            # single-project endpoints; both validate the (existing) project id.
            overview = self.project_overview.overview(project.id)
            health = self.health.health(project_id=project.id)
            rows.append(
                WorkspaceProjectRow(
                    project_id=project.id,
                    project_name=project.name,
                    lifecycle=overview.lifecycle,
                    created_at=project.created_at,
                    counts=overview.counts,
                    ready=health.ready,
                    issues=health.issues,
                )
            )

        return WorkspaceProjectBoard(
            projects=rows,
            total=total,
            by_lifecycle=by_lifecycle,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceProjectsRepository"]
