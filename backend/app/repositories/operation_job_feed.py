"""Authoritative per-operation job feed repository.

The feed is derived fresh from the ``JOBS`` collection — the same store
``JobRepository`` writes, ``JobStatsRepository`` aggregates,
``OperationExecutionStatsRepository`` measures and ``JobFeedRepository``
projects — so this operation-scoped view can never drift from ``/jobs/feed`` or
``/operations/{id}/stats``. There is no persisted feed or second index; removing
this router leaves no collection behind.

The operation id is validated against the versioned catalog (the same registry
``JobRepository.submit`` checks) so an unknown operation uses the shared 404
``operation_not_found`` envelope. An optional ``project_id`` is validated against
the project store (shared 404 ``project_not_found``). Project display names are
joined from the authoritative ``PROJECTS`` store with a stable fallback for a
missing project. Ordering is descending ``(created_at, job_id)`` so the newest
job comes first and ties break deterministically across the in-memory and SQLite
adapters; bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/operationJobFeed.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..catalog import get_operation_spec
from ..errors import NotFoundError
from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.job_feed import JobFeedItem
from ..schemas.operation import Job, JobStatus
from ..schemas.operation_job_feed import OperationJobFeed
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository

_UNKNOWN_PROJECT_NAME = "Unknown project"


class OperationJobFeedRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects

    def feed(
        self,
        *,
        operation_id: str,
        project_id: UUID | None = None,
        status: JobStatus | None = None,
        limit: int = 50,
    ) -> OperationJobFeed:
        """Build the newest-first job feed for one catalog operation.

        ``total`` counts every matching job before the ``limit`` page is applied.
        ``items`` holds at most ``limit`` entries in descending
        ``(created_at, job_id)`` order with a stable id tie-break.
        """
        if get_operation_spec(operation_id) is None:
            raise NotFoundError("Operation", operation_id)
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        project_names = {
            project.id: project.name
            for project in self._load_all(Collections.PROJECTS, Project)
        }

        jobs = [
            job
            for job in self._load_all(Collections.JOBS, Job)
            if job.operation_id == operation_id
            and (project_id is None or job.project_id == project_id)
            and (status is None or job.status == status)
        ]
        jobs.sort(key=lambda job: (job.created_at, str(job.id)), reverse=True)

        items = [
            JobFeedItem(
                job_id=job.id,
                project_id=job.project_id,
                project_name=project_names.get(job.project_id, _UNKNOWN_PROJECT_NAME),
                operation_id=job.operation_id,
                status=job.status,
                progress=job.progress,
                attempt=job.attempt,
                created_by=job.created_by,
                created_at=job.created_at,
                started_at=job.started_at,
                finished_at=job.finished_at,
            )
            for job in jobs
        ]

        return OperationJobFeed(
            operation_id=operation_id,
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["OperationJobFeedRepository", "_UNKNOWN_PROJECT_NAME"]
