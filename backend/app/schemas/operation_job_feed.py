"""Authoritative per-operation job feed contracts.

``GET /operations/{operation_id}/jobs`` complements the catalog-wide
``/operations/feed`` (operation cards), ``/operations/{id}/stats`` (execution
metrics) and ``GET /jobs/feed`` (the workspace-wide job feed) with a drill-down
from one catalog operation to the jobs that executed it. It is derived fresh
from the authoritative ``JOBS`` collection — the same store ``JobRepository``
writes and ``JobStatsRepository`` aggregates — so there is no second index to
drift and removing the router leaves no collection behind.

Each item reuses the canonical ``JobFeedItem`` wire shape so this view cannot
disagree with ``/jobs/feed`` about job projection or lifecycle naming.
``total`` counts every job in scope before the ``limit`` page is applied. An
unknown operation uses the shared 404 ``operation_not_found`` envelope; an
unknown ``project_id`` uses ``project_not_found``; malformed ids, an invalid
``status`` or an invalid ``limit`` use the shared 422 envelope.

Mirrored in ``frontend/src/types/operationJobFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .job_feed import JobFeedItem


class OperationJobFeed(ContractModel):
    """A bounded, newest-first page of jobs for one operation with a total."""

    operation_id: NonEmptyStr
    items: list[JobFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = ["OperationJobFeed"]
