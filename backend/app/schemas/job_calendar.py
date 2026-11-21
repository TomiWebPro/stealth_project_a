"""Authoritative job calendar contracts.

The job feed (``schemas/job_feed``) and job stats (``schemas/job_stats``) expose
jobs newest-first and as aggregates, but neither groups them into calendar days —
the shape a heatmap or "daily job activity" panel needs. This snapshot fills that
gap: jobs are bucketed by their UTC calendar day, each day carrying a zero-filled
per-status breakdown, plus whole-scope totals and newest-job recency.

Everything is derived fresh from the same authoritative job derivation as
``GET /jobs/feed`` on every call (no second index to drift; removing the router
leaves no collection behind). Only days that actually contain jobs are returned —
a client can map them onto a calendar grid where absent days have zero activity —
and they are ordered newest-first by ISO date so the page is deterministic across
the in-memory and SQLite adapters. ``total`` (active days), ``total_jobs`` and
``by_status`` describe the whole filtered scope before the ``limit`` page.

Mirrors ``frontend/src/types/jobCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .job_stats import JobStatusCount


class JobCalendarDay(ContractModel):
    """Jobs recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_status: list[JobStatusCount] = Field(default_factory=list)


class JobCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope job totals.

    ``total`` is the number of distinct active days and ``total_jobs`` the number
    of jobs in scope, both before the ``limit`` page. ``by_status`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_job_at`` is ``None`` when there are no jobs in scope.
    """

    days: list[JobCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_jobs: int = Field(ge=0)
    by_status: list[JobStatusCount] = Field(default_factory=list)
    newest_job_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["JobCalendar", "JobCalendarDay"]
