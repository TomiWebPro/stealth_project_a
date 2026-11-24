"""Authoritative workspace retry-board repository.

The board reuses the canonical single-retry derivation so it cannot drift:
``RetryOverviewRepository.overview`` supplies each row's identity, project
context and whole-project/whole-workspace counts. Rows are paged from the same
authoritative retry feed ``RetryFeedRepository.feed`` (backing ``/retries/feed``
and ``/retries/stats``) reads; the zero-filled status breakdown uses the
canonical ``JobStatus`` literal and ``RetryStatusCount`` wire shape as
``/retries/stats``. All reads are fresh on every call — there is no second index
to maintain and removing the router leaves no collection behind.

Retries arrive newest-first with a deterministic ``(retried_at, job_id)``
tie-break from the authoritative feed (orphan ledger entries with a missing job
are skipped). ``total`` and the zero-filled ``by_status`` breakdown count the
whole filtered scope before the ``limit`` page. The optional ``status`` filter
narrows that scope using the same canonical status value the breakdown buckets;
an unknown ``project_id`` raises ``NotFoundError`` for the shared 404 envelope,
while filters and ``limit`` are validated at the router (shared 422 envelope).
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.operation import JobStatus
from ..schemas.retry_stats import RetryStatusCount
from ..schemas.workspace_retries import WorkspaceRetryBoard, WorkspaceRetryRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .retry_feed import RetryFeedRepository
from .retry_overview import RetryOverviewRepository

_STATUSES = tuple(get_args(JobStatus))
# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every derived retry in the filtered scope.
_ALL_RETRIES = 10**9


class WorkspaceRetriesRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        retry_feed: RetryFeedRepository,
        retry_overview: RetryOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.retry_feed = retry_feed
        self.retry_overview = retry_overview

    def board(
        self,
        *,
        status: JobStatus | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceRetryBoard:
        """Build a fresh, per-retried-job snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /retries/feed or /retries/stats. Unbounded here; the router bounds `limit`.
        feed = self.retry_feed.feed(project_id=project_id, limit=_ALL_RETRIES)
        items = feed.items
        if status is not None:
            items = [item for item in items if item.status == status]

        status_counts = Counter(item.status for item in items)
        by_status = [
            RetryStatusCount(status=current, jobs=status_counts.get(current, 0))
            for current in _STATUSES
        ]

        rows: list[WorkspaceRetryRow] = []
        for item in items[:limit]:
            # Reuse the canonical single-retry derivation so each row agrees with
            # GET /retries/{job_id}/overview. recent_limit=0 avoids materialising
            # the sibling page (which is not part of a board row).
            overview = self.retry_overview.overview(item.job_id, recent_limit=0)
            rows.append(
                WorkspaceRetryRow(
                    job_id=overview.job_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    operation_id=overview.operation_id,
                    status=overview.status,
                    attempt=overview.attempt,
                    retries=overview.retries,
                    retried_at=overview.retried_at,
                    counts=overview.counts,
                )
            )

        return WorkspaceRetryBoard(
            retries=rows,
            total=len(items),
            by_status=by_status,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceRetriesRepository"]
