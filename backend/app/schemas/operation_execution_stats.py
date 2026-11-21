"""Authoritative per-operation execution statistics contracts.

``GET /operations/{operation_id}/stats`` complements the catalog-wide
``/operations/stats`` (catalog shape) and ``/jobs/stats`` (workspace-wide job
metrics) with a single operation's *execution* history derived fresh from the
authoritative ``JOBS`` store — the same collection the job repository writes and
``JobStatsRepository`` aggregates, so there is no second index to drift.

The breakdown reuses the canonical ``JobStatusCount`` bucket so this view cannot
disagree with ``/jobs/stats`` about lifecycle status naming or ordering. An
optional ``project_id`` narrows the same derivation to one project. An unknown
operation uses the shared 404 ``operation_not_found`` envelope; an unknown
project uses ``project_not_found``; malformed ids use the shared 422 envelope.

Mirrored in ``frontend/src/types/operationExecutionStats.ts`` — parity is
enforced by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .job_stats import JobStatusCount


class OperationExecutionStats(ContractModel):
    """Execution metrics for one catalog operation, derived from job records."""

    operation_id: NonEmptyStr
    total: int = Field(ge=0)
    by_status: list[JobStatusCount] = Field(default_factory=list)
    succeeded: int = Field(ge=0)
    failed: int = Field(ge=0)
    canceled: int = Field(ge=0)
    success_rate: float = Field(ge=0.0, le=1.0, default=0.0)
    in_flight: int = Field(ge=0)
    completed: int = Field(ge=0)
    average_duration_seconds: float | None = None
    newest_job_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["OperationExecutionStats"]
