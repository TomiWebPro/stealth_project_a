"""Authoritative workspace retry-board contracts.

``GET /retries/feed`` gives a newest-first stream of retried jobs and
``GET /retries/{job_id}/overview`` gives one retried job's identity, project
context and whole-project/whole-workspace counts. A management table needs the
per-job view of *every* retried job in one bounded page; requesting those views
one by one would be an N+1 round-trip risk and could read them at different
times. This snapshot fills that gap: one filterable, newest-first page of
per-job rows, each reusing the canonical single-retry overview derivation so the
board cannot drift from it.

Everything is computed fresh from the authoritative ``JOB_RETRIES`` idempotency
ledger joined to ``JOBS``/``PROJECTS`` on every call: there is no second index to
maintain and removing the router leaves no collection behind. ``total`` and the
zero-filled ``by_status`` breakdown describe the whole filtered scope and are
never bounded by ``limit``; only ``retries`` is a bounded page. ``by_status`` is
zero-filled over every canonical ``JobStatus`` using the same
``RetryStatusCount`` wire shape ``/retries/stats`` uses, so the breakdown agrees
with that snapshot.

Mirrors ``frontend/src/types/workspaceRetries.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .operation import JobStatus
from .retry_overview import RetryOverviewCounts
from .retry_stats import RetryStatusCount


class WorkspaceRetryRow(ContractModel):
    """One retried job in the workspace board, derived from authoritative stores."""

    job_id: UUID
    project_id: UUID
    project_name: str
    operation_id: str
    status: JobStatus
    attempt: int = Field(ge=1)
    retries: int = Field(ge=1)
    retried_at: Timestamp
    counts: RetryOverviewCounts


class WorkspaceRetryBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-retried-job snapshots.

    ``total`` and ``by_status`` describe the whole filtered scope (after the
    optional status/project filters) and agree with ``/retries/stats`` for the
    same scope; only ``retries`` is narrowed by ``limit``. The breakdown is
    zero-filled over every canonical job status.
    """

    retries: list[WorkspaceRetryRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_status: list[RetryStatusCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceRetryBoard", "WorkspaceRetryRow"]
