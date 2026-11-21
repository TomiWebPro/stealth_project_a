"""Authoritative per-operation execution statistics repository.

Statistics are derived fresh from the authoritative ``JOBS`` collection on every
call — the same store ``JobRepository`` writes and ``JobStatsRepository``
aggregates — so there is no second index to drift and removing the router leaves
no collection behind.

The operation id is validated against the versioned catalog (the same registry
``JobRepository.submit`` checks) so an unknown operation uses the shared 404
``operation_not_found`` envelope. An optional ``project_id`` scope is validated
against the project store (shared 404 ``project_not_found``). ``by_status`` is
zero-filled over the canonical lifecycle order and reuses ``JobStatusCount`` so
this view cannot disagree with ``/jobs/stats``; ordering and rounding rules are
kept identical to ``JobStatsRepository`` (including the shared duration helper)
for the same reason.

Mirrors ``frontend/src/types/operationExecutionStats.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..catalog import get_operation_spec
from ..errors import NotFoundError
from ..schemas.common import utcnow
from ..schemas.job_stats import JobStatusCount
from ..schemas.operation import Job, JobStatus
from ..schemas.operation_execution_stats import OperationExecutionStats
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .job_stats import _duration_seconds
from .projects import ProjectRepository

_STATUSES = tuple(get_args(JobStatus))


class OperationExecutionStatsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects

    def stats(self, *, operation_id: str, project_id: UUID | None = None) -> OperationExecutionStats:
        """Build fresh execution metrics for one catalog operation."""
        if get_operation_spec(operation_id) is None:
            raise NotFoundError("Operation", operation_id)
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        jobs = [
            job
            for job in self._load_all(Collections.JOBS, Job)
            if job.operation_id == operation_id
            and (project_id is None or job.project_id == project_id)
        ]

        status_counts: Counter[str] = Counter(job.status for job in jobs)
        by_status = [
            JobStatusCount(status=status, count=status_counts.get(status, 0))
            for status in _STATUSES
        ]

        successful = status_counts.get("succeeded", 0)
        failures = status_counts.get("failed", 0)
        canceled = status_counts.get("canceled", 0)
        terminal = successful + failures
        success_rate = round(successful / terminal, 3) if terminal else 0.0

        in_flight = status_counts.get("queued", 0) + status_counts.get("running", 0)
        completed = terminal + canceled

        durations = [
            duration
            for job in jobs
            if (duration := _duration_seconds(job)) is not None
        ]
        average_duration = round(sum(durations) / len(durations), 3) if durations else None

        newest_job_at = max((job.created_at for job in jobs), default=None)

        return OperationExecutionStats(
            operation_id=operation_id,
            total=len(jobs),
            by_status=by_status,
            succeeded=successful,
            failed=failures,
            canceled=canceled,
            success_rate=success_rate,
            in_flight=in_flight,
            completed=completed,
            average_duration_seconds=average_duration,
            newest_job_at=newest_job_at,
            generated_at=self.clock(),
        )


__all__ = ["OperationExecutionStatsRepository"]
