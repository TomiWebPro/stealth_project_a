"""Authoritative workspace job-board repository.

The board reuses the canonical single-job derivation so it cannot drift:
``JobOverviewRepository.overview`` supplies each row's identity, lifecycle
fields and event/retry counts, reading the same authoritative stores this
repository pages over. The zero-filled status breakdown uses the same canonical
``JobStatus`` literal and ``JobStatusCount`` type as ``JobStatsRepository`` so
the unfiltered board agrees with ``/jobs/stats``. All reads are fresh on every
call — there is no second index to maintain and removing the router leaves no
collection behind.

Jobs are ordered by descending ``(created_at, id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled breakdown count the whole filtered scope before the ``limit`` page.
The optional filters and ``limit`` bound are validated at the router (shared 422
envelope); an unknown ``project_id`` raises ``NotFoundError`` for the shared 404
envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.job_stats import JobStatusCount
from ..schemas.operation import Job, JobStatus
from ..schemas.workspace_jobs import WorkspaceJobBoard, WorkspaceJobRow
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .job_overview import JobOverviewRepository
from .projects import ProjectRepository

_STATUSES = get_args(JobStatus)


class WorkspaceJobsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        job_overview: JobOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.job_overview = job_overview

    def board(
        self,
        *,
        status: JobStatus | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceJobBoard:
        """Build a fresh, per-job snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        jobs = [
            job
            for job in self._load_all(Collections.JOBS, Job)
            if (project_id is None or job.project_id == project_id)
            and (status is None or job.status == status)
        ]
        jobs.sort(key=lambda job: (job.created_at, str(job.id)), reverse=True)

        status_counts = Counter(job.status for job in jobs)
        by_status = [
            JobStatusCount(status=current, count=status_counts.get(current, 0))
            for current in _STATUSES
        ]

        rows: list[WorkspaceJobRow] = []
        for job in jobs[:limit]:
            # Reuse the canonical single-job derivation so each row agrees with
            # GET /jobs/{id}/overview; its recent events are not part of a board
            # row, so no per-row event page is requested.
            overview = self.job_overview.overview(job.id, recent_limit=0)
            rows.append(
                WorkspaceJobRow(
                    job_id=overview.job_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    operation_id=overview.operation_id,
                    status=overview.status,
                    progress=overview.progress,
                    attempt=overview.attempt,
                    created_by=overview.created_by,
                    created_at=overview.created_at,
                    started_at=overview.started_at,
                    finished_at=overview.finished_at,
                    result=overview.result,
                    error=overview.error,
                    counts=overview.counts,
                )
            )

        return WorkspaceJobBoard(
            jobs=rows,
            total=len(jobs),
            by_status=by_status,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceJobsRepository"]
