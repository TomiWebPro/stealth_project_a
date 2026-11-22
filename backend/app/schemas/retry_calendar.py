"""Authoritative job retry calendar contracts.

``GET /retries/stats`` reports totals and ``GET /retries/feed`` projects retried
jobs newest-first, but neither groups them into calendar days — the shape a
heatmap or "daily retry activity" panel needs. This snapshot fills that gap:
retried jobs are bucketed by the UTC calendar day of their ``retried_at``
recency signal, each day carrying a zero-filled per-status breakdown, plus
whole-scope totals and newest-retry recency.

Everything is derived fresh from the same authoritative retry-feed derivation as
``GET /retries/feed`` on every call (no second index to drift; removing the
router leaves no collection behind). The ledger is timestamp-free, so a job's
``retried_at`` is the most recent activity timestamp (created/started/finished)
of the joined job — identical to the feed and ``/retries/stats``. Only days that
actually contain retried jobs are returned — a client can map them onto a
calendar grid where absent days have zero activity — and they are ordered
newest-first by ISO date so the page is deterministic across the in-memory and
SQLite adapters. ``total`` (active days), ``total_jobs``, ``total_retries`` and
``by_status`` describe the whole filtered scope before the ``limit`` page.

``by_status`` reuses the canonical ``RetryStatusCount`` from
``/retries/stats`` so the two views cannot drift.

Mirrors ``frontend/src/types/retryCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .retry_stats import RetryStatusCount


class RetryCalendarDay(ContractModel):
    """Retried jobs recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_status: list[RetryStatusCount] = Field(default_factory=list)


class RetryCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope retry totals.

    ``total`` is the number of distinct active days; ``total_jobs`` the number of
    distinct retried jobs and ``total_retries`` the number of accepted retries
    in scope, both before the ``limit`` page. ``by_status`` is a zero-filled
    breakdown of retried jobs over the whole filtered scope and is never bounded
    by the page. ``newest_retry_at`` is ``None`` when nothing was retried.
    """

    days: list[RetryCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_jobs: int = Field(ge=0)
    total_retries: int = Field(ge=0)
    by_status: list[RetryStatusCount] = Field(default_factory=list)
    newest_retry_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["RetryCalendar", "RetryCalendarDay"]
