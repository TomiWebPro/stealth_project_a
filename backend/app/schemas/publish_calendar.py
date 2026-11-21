"""Authoritative publish calendar contracts.

``GET /publishes`` and ``GET /publishes/stats`` expose published deliverables
newest-first and as aggregates, but neither groups them into calendar days — the
shape a heatmap or "daily publish activity" panel needs. This snapshot fills that
gap: published assets are bucketed by their UTC calendar day (the receipt's
``published_at``), each day carrying a zero-filled per-asset-type breakdown, plus
whole-scope totals and newest-publish recency.

Everything is derived fresh from the same authoritative publish derivation as
``GET /publishes`` on every call (no second index to drift; removing the router
leaves no collection behind). Soft-deleted and unpublished assets are excluded,
matching the feed and the publish stats. Only days that actually contain
publishes are returned — a client can map them onto a calendar grid where absent
days have zero activity — ordered newest-first by ISO date so the page is
deterministic across the in-memory and SQLite adapters. ``total`` (active days),
``total_published`` and ``by_type`` describe the whole filtered scope before the
``limit`` page; ``by_type`` is zero-filled over the canonical asset type order to
agree with the asset calendar.

Mirrors ``frontend/src/types/publishCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .asset_stats import AssetTypeCount
from .common import ContractModel, Timestamp


class PublishCalendarDay(ContractModel):
    """Published assets recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_type: list[AssetTypeCount] = Field(default_factory=list)


class PublishCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope publish totals.

    ``total`` is the number of distinct active days and ``total_published`` the
    number of published assets in scope, both before the ``limit`` page.
    ``by_type`` is a zero-filled breakdown over the whole filtered scope and is
    never bounded by the page. ``newest_published_at`` is ``None`` when there are
    no publishes in scope.
    """

    days: list[PublishCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_published: int = Field(ge=0)
    by_type: list[AssetTypeCount] = Field(default_factory=list)
    newest_published_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["PublishCalendar", "PublishCalendarDay"]
