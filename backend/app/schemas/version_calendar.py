"""Authoritative asset version calendar contracts.

``GET /versions/feed`` and ``GET /versions/stats`` expose version records
newest-first and as aggregates, but neither groups them into calendar days — the
shape a heatmap or "daily version activity" panel needs. This snapshot fills that
gap: version records are bucketed by their UTC calendar day, each day carrying a
zero-filled per-version-number breakdown, plus whole-scope totals and
newest-version recency.

Everything is derived fresh from the same authoritative version derivation as
``GET /versions/feed`` on every call (no second index to drift; removing the
router leaves no collection behind). Versions of soft-deleted/unknown assets are
excluded, matching the feed and the version stats. Only days that actually
contain version records are returned — a client can map them onto a calendar grid
where absent days have zero activity — ordered newest-first by ISO date so the
page is deterministic across the in-memory and SQLite adapters. ``total``
(active days), ``total_versions`` and ``by_version`` describe the whole filtered
scope before the ``limit`` page; ``by_version`` is ordered by ascending version
number to agree with ``/versions/stats``.

Mirrors ``frontend/src/types/versionCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .version_stats import VersionNumberCount


class VersionCalendarDay(ContractModel):
    """Version records created on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_version: list[VersionNumberCount] = Field(default_factory=list)


class VersionCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope version totals.

    ``total`` is the number of distinct active days and ``total_versions`` the
    number of version records in scope, both before the ``limit`` page.
    ``by_version`` is a breakdown over the whole filtered scope and is never
    bounded by the page. ``newest_version_at`` is ``None`` when there are no
    version records in scope.
    """

    days: list[VersionCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_versions: int = Field(ge=0)
    by_version: list[VersionNumberCount] = Field(default_factory=list)
    newest_version_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["VersionCalendar", "VersionCalendarDay"]
