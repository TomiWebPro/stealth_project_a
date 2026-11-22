"""Authoritative job-domain overview contracts.

The Jobs screen needs one compact snapshot for an "execution" dashboard card:
whole-scope job totals, the same zero-filled status/per-operation breakdowns
``GET /jobs/stats`` computes, and a few newest jobs from ``GET /jobs/feed``.
Requesting those separately would mean two round trips and a chance of reading
them at different times; deriving the combined view on the backend — where jobs
are authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative job store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts, breakdowns and success/timing signals describe the whole
filtered scope and are never bounded by ``recent_limit``; only ``recent_jobs``
is a bounded newest-first page. An optional ``project_id`` narrows the entire
snapshot to one project.

Mirrored in ``frontend/src/types/jobDomainOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .job_feed import JobFeedItem
from .job_stats import JobStatusCount, OperationJobStat


class JobDomainOverviewCounts(ContractModel):
    """Whole-scope execution totals derived from the authoritative job store."""

    total: int = Field(ge=0)
    in_flight: int = Field(ge=0)
    completed: int = Field(ge=0)
    success_rate: float = Field(ge=0.0, le=1.0, default=0.0)
    average_duration_seconds: float | None = None


class JobDomainOverview(ContractModel):
    """A job-domain dashboard snapshot from the authoritative job store.

    ``counts``, ``by_status`` and ``by_operation`` describe the whole filtered
    scope and agree with ``GET /jobs/stats``; ``recent_jobs`` is a bounded
    newest-first page from ``GET /jobs/feed``.
    """

    counts: JobDomainOverviewCounts
    by_status: list[JobStatusCount] = Field(default_factory=list)
    by_operation: list[OperationJobStat] = Field(default_factory=list)
    recent_jobs: list[JobFeedItem] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "JobDomainOverview",
    "JobDomainOverviewCounts",
]
