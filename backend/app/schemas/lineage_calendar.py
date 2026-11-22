"""Authoritative asset lineage calendar contracts.

``GET /lineage/feed`` projects typed asset relationships newest-first and
``GET /lineage/stats`` aggregates them, but neither groups them into calendar
days — the shape a heatmap or "daily lineage activity" panel needs. This snapshot
fills that gap: relationships are bucketed by the UTC calendar day of their
``created_at``, each day carrying a zero-filled per-type breakdown, plus
whole-scope totals and newest-relationship recency.

Everything is derived fresh from the same authoritative lineage-feed derivation
as ``GET /lineage/feed`` on every call (no second index to drift; removing the
router leaves no collection behind). Links from soft-deleted/unknown source
assets are excluded exactly as in the feed and ``/lineage/stats``, so the
calendar's ``total_relationships`` can never disagree with the feed's ``total``
or the snapshot's ``total_relationships``. Only days that actually contain
relationships are returned — a client can map them onto a calendar grid where
absent days have zero activity — and they are ordered newest-first by ISO date so
the page is deterministic across the in-memory and SQLite adapters. ``total``
(active days), ``total_relationships`` and ``by_type`` describe the whole
filtered scope before the ``limit`` page.

``by_type`` reuses the canonical ``LineageTypeCount`` from ``/lineage/stats`` so
the two views cannot drift.

Mirrors ``frontend/src/types/lineageCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .lineage_stats import LineageTypeCount


class LineageCalendarDay(ContractModel):
    """Typed relationships recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_type: list[LineageTypeCount] = Field(default_factory=list)


class LineageCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope lineage totals.

    ``total`` is the number of distinct active days and ``total_relationships``
    the number of relationships in scope, both before the ``limit`` page.
    ``by_type`` is a zero-filled breakdown over the whole filtered scope and is
    never bounded by the page. ``newest_relationship_at`` is ``None`` when there
    are no relationships in scope.
    """

    days: list[LineageCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_relationships: int = Field(ge=0)
    by_type: list[LineageTypeCount] = Field(default_factory=list)
    newest_relationship_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["LineageCalendar", "LineageCalendarDay"]
