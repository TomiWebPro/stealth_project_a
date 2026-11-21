"""Authoritative upload-ticket calendar contracts.

The upload feed (``schemas/upload_feed``) and upload stats (``schemas/upload_stats``)
expose tickets newest-first and as aggregates, but neither groups them into calendar
days — the shape a heatmap or "daily upload activity" panel needs. This snapshot
fills that gap: tickets are bucketed by their UTC calendar day, each day carrying a
zero-filled per-status breakdown, plus whole-scope totals and newest-ticket recency.

Everything is derived fresh from the same authoritative upload feed derivation as
``GET /uploads/feed`` on every call (no second index to drift; removing the router
leaves no collection behind). Only days that actually contain tickets are returned —
a client can map them onto a calendar grid where absent days have zero activity —
and they are ordered newest-first by ISO date so the page is deterministic across
the in-memory and SQLite adapters. ``total`` (active days), ``total_uploads`` and
``by_status`` describe the whole filtered scope before the ``limit`` page.

Mirrors ``frontend/src/types/uploadCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .upload_stats import UploadStatusCount


class UploadCalendarDay(ContractModel):
    """Upload tickets recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_status: list[UploadStatusCount] = Field(default_factory=list)


class UploadCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope ticket totals.

    ``total`` is the number of distinct active days and ``total_uploads`` the number
    of tickets in scope, both before the ``limit`` page. ``by_status`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by the
    page. ``newest_upload_at`` is ``None`` when there are no tickets in scope.
    """

    days: list[UploadCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_uploads: int = Field(ge=0)
    by_status: list[UploadStatusCount] = Field(default_factory=list)
    newest_upload_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["UploadCalendar", "UploadCalendarDay"]
