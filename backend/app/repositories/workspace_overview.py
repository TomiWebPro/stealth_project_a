"""Authoritative workspace command-center overview repository.

The snapshot combines existing authoritative projections so it cannot drift:
``WorkspaceHealthRepository.health`` supplies the readiness block and
``ActivityRepository.feed`` the bounded newest-first activity page, both of
which derive their data from the same stores this repository counts. All reads
are fresh on every call — there is no second index to maintain and removing the
router leaves no collection behind.

Entity counts are derived with the same rules as the canonical views:
``projects`` counts every project (matching ``GET /projects``), ``assets``
excludes soft-deleted assets (matching ``GET /assets`` and ``/assets/stats``),
and ``jobs``/``conversations``/``comments`` count every stored record. An
optional ``project_id`` narrows those four scoped counts, the health block and
the activity page; ``enabled_extensions`` stays workspace-wide, matching the
provider/extension scope of ``GET /workspace/health``. An unknown project
raises ``NotFoundError`` through every reused derivation so the shared 404
envelope is used; bound validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.conversation import Conversation
from ..schemas.operation import Job
from ..schemas.orchestration import Comment
from ..schemas.provider import Extension
from ..schemas.workspace_overview import (
    WorkspaceOverview,
    WorkspaceOverviewCounts,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository
from .workspace_health import WorkspaceHealthRepository
from .activity import ActivityRepository


class WorkspaceOverviewRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        health: WorkspaceHealthRepository,
        activity: ActivityRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.health = health
        self.activity = activity

    def overview(
        self,
        *,
        project_id: UUID | None = None,
        recent_limit: int = 5,
    ) -> WorkspaceOverview:
        """Build a fresh workspace snapshot combining the canonical views."""
        project_name: str | None = None
        if project_id is not None:
            project = self.projects.get_or_raise(project_id)
            project_name = project.name

        # Reuse the canonical derivations so the health block and the activity
        # page agree with their standalone endpoints; both validate project_id.
        health = self.health.health(project_id=project_id)
        activity = self.activity.feed(project_id=project_id, limit=recent_limit)

        all_projects = self._load_all(Collections.PROJECTS, Project)
        all_assets = [
            asset
            for asset in self._load_all(Collections.ASSETS, Asset)
            if asset.status != "deleted"
        ]
        all_jobs = self._load_all(Collections.JOBS, Job)
        all_conversations = self._load_all(Collections.CONVERSATIONS, Conversation)
        all_comments = self._load_all(Collections.COMMENTS, Comment)
        all_extensions = self._load_all(Collections.EXTENSIONS, Extension)

        def scoped(records: list, project_attr: str = "project_id") -> list:
            if project_id is None:
                return records
            return [record for record in records if getattr(record, project_attr) == project_id]

        counts = WorkspaceOverviewCounts(
            projects=len(scoped(all_projects, "id")),
            assets=len(scoped(all_assets)),
            conversations=len(scoped(all_conversations)),
            jobs=len(scoped(all_jobs)),
            comments=len(scoped(all_comments)),
            # Extension trust is workspace-wide, matching /workspace/health.
            enabled_extensions=sum(1 for ext in all_extensions if ext.status == "enabled"),
        )

        return WorkspaceOverview(
            project_id=project_id,
            project_name=project_name,
            counts=counts,
            health=health,
            recent_activity=activity.events,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceOverviewRepository"]
