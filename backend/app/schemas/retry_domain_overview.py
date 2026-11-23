"""Authoritative retry-domain overview contracts.

The retry UX needs one compact snapshot combining the aggregate view
``GET /retries/stats`` computes with the newest-first rows ``GET /retries/feed``
projects. Requesting those separately means two round trips and a chance of
reading them at different times; deriving the combined view on the backend —
where the authoritative ``JOB_RETRIES`` ledger lives — keeps every client reading
the same numbers.

Everything is computed fresh from the authoritative retry ledger joined to its
jobs/projects on every call: there is no second index to drift and removing the
router leaves no collection behind. The counts, breakdowns and recency signal
always describe the whole filtered scope and are never bounded by
``recent_limit``; only ``recent_retries`` is a bounded newest-first page.
``newest_retry_at`` is ``None`` when the scope holds no retries. An optional
``project_id`` narrows the entire snapshot to one project (an unknown project
uses the shared 404 envelope).

Mirrored in ``frontend/src/types/retryDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .retry_feed import RetryFeedItem
from .retry_stats import RetryProjectCount, RetryStatusCount


class RetryDomainOverviewCounts(ContractModel):
    """Whole-scope retry totals derived from the authoritative retry ledger."""

    total_retries: int = Field(ge=0)
    total_jobs: int = Field(ge=0)


class RetryDomainOverview(ContractModel):
    """A retry-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_status``, ``by_project`` and ``newest_retry_at`` describe the
    whole filtered scope and agree with ``GET /retries/stats``; ``recent_retries``
    is a bounded newest-first page from ``GET /retries/feed``.
    """

    counts: RetryDomainOverviewCounts
    by_status: list[RetryStatusCount] = Field(default_factory=list)
    by_project: list[RetryProjectCount] = Field(default_factory=list)
    recent_retries: list[RetryFeedItem] = Field(default_factory=list)
    newest_retry_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "RetryDomainOverview",
    "RetryDomainOverviewCounts",
]
