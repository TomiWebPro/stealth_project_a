"""Authoritative workspace job-board contracts.

``GET /jobs/feed`` gives a newest-first stream of jobs and
``GET /jobs/{id}/overview`` gives one job's identity/counts. A management table
needs the per-job view of *every* job in one bounded page; requesting those views
one by one would be an N+1 round-trip risk and could read them at different
times. This snapshot fills that gap: one filterable, newest-first page of
per-job rows, each reusing the canonical single-job overview derivation so the
board cannot drift from ``/jobs/{id}/overview``.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. ``total`` and the zero-filled ``by_status`` breakdown describe the whole
filtered scope and are never bounded by ``limit``; only ``jobs`` is a bounded
page.

Mirrors ``frontend/src/types/workspaceJobs.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .job_overview import JobOverviewCounts
from .job_stats import JobStatusCount
from .operation import JobError, JobResult, JobStatus


class WorkspaceJobRow(ContractModel):
    """One job in the workspace board, derived from the authoritative stores."""

    job_id: UUID
    project_id: UUID
    project_name: str
    operation_id: NonEmptyStr
    status: JobStatus
    progress: float = Field(ge=0.0, le=1.0)
    attempt: int = Field(ge=1)
    created_by: UUID
    created_at: Timestamp
    started_at: Timestamp | None = None
    finished_at: Timestamp | None = None
    result: JobResult | None = None
    error: JobError | None = None
    counts: JobOverviewCounts


class WorkspaceJobBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-job snapshots.

    ``total`` and ``by_status`` describe the whole filtered scope (after the
    optional status/project filters) and agree with ``/jobs/stats`` for the
    unfiltered scope; only ``jobs`` is narrowed by ``limit``. The breakdown is
    zero-filled over the canonical job status order.
    """

    jobs: list[WorkspaceJobRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_status: list[JobStatusCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceJobBoard", "WorkspaceJobRow"]
