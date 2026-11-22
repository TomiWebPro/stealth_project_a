"""Authoritative orchestration calendar contracts.

``GET /orchestration/feed`` projects plans and runs newest-first and
``GET /orchestration/stats`` aggregates them, but neither groups them into
calendar days — the shape a heatmap or "daily orchestration activity" panel
needs. This snapshot fills that gap: plans/runs are bucketed by the UTC calendar
day of their ``created_at``, each day carrying a zero-filled per-kind (plan/run)
breakdown, plus whole-scope totals and newest-item recency.

Everything is derived fresh from the same authoritative orchestration-feed
derivation as ``GET /orchestration/feed`` on every call (no second index to
drift; removing the router leaves no collection behind). Runs whose plan is
missing are excluded exactly as in the feed and ``/orchestration/stats``, so the
calendar's ``total_items`` can never disagree with the feed's ``total``. Only
days that actually contain plans/runs are returned — a client can map them onto
a calendar grid where absent days have zero activity — and they are ordered
newest-first by ISO date so the page is deterministic across the in-memory and
SQLite adapters. ``total`` (active days), ``total_items`` and ``by_kind``
describe the whole filtered scope before the ``limit`` page.

``by_kind`` uses the canonical ``OrchestrationFeedKind`` from
``/orchestration/feed`` so the two views cannot drift: every item has exactly one
kind, so the buckets always partition the scope.

Mirrors ``frontend/src/types/orchestrationCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .orchestration_feed import OrchestrationFeedKind


class OrchestrationCalendarKindCount(ContractModel):
    """Number of orchestration items (plans or runs) of one canonical kind."""

    kind: OrchestrationFeedKind
    count: int = Field(ge=0)


class OrchestrationCalendarDay(ContractModel):
    """Plans/runs recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_kind: list[OrchestrationCalendarKindCount] = Field(default_factory=list)


class OrchestrationCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope orchestration totals.

    ``total`` is the number of distinct active days and ``total_items`` the
    number of plans/runs in scope, both before the ``limit`` page. ``by_kind`` is
    a zero-filled breakdown over the whole filtered scope and is never bounded
    by the page. ``newest_item_at`` is ``None`` when there are no items in scope.
    """

    days: list[OrchestrationCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_items: int = Field(ge=0)
    by_kind: list[OrchestrationCalendarKindCount] = Field(default_factory=list)
    newest_item_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "OrchestrationCalendar",
    "OrchestrationCalendarDay",
    "OrchestrationCalendarKindCount",
]
