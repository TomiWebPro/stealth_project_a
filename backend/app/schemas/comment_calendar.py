"""Authoritative comment calendar contracts.

``GET /comments/feed`` and ``GET /comments/stats`` expose comments newest-first
and as aggregates, but neither groups them into calendar days — the shape a
heatmap or "daily collaboration activity" panel needs. This snapshot fills that
gap: comments are bucketed by their UTC calendar day, each day carrying a
zero-filled asset/project reference breakdown, plus whole-scope totals and
newest-comment recency.

Everything is derived fresh from the same authoritative comment derivation as
``GET /comments/feed`` on every call (no second index to drift; removing the
router leaves no collection behind). Only days that actually contain comments
are returned — a client can map them onto a calendar grid where absent days have
zero activity — ordered newest-first by ISO date so the page is deterministic
across the in-memory and SQLite adapters. ``total`` (active days),
``total_comments`` and ``by_reference`` describe the whole filtered scope before
the ``limit`` page; ``by_reference`` is zero-filled over the canonical reference
categories to agree with ``/comments/stats``.

Mirrors ``frontend/src/types/commentCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .comment_stats import CommentReferenceCount
from .common import ContractModel, Timestamp


class CommentCalendarDay(ContractModel):
    """Comments recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_reference: list[CommentReferenceCount] = Field(default_factory=list)


class CommentCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope comment totals.

    ``total`` is the number of distinct active days and ``total_comments`` the
    number of comments in scope, both before the ``limit`` page. ``by_reference``
    is a zero-filled breakdown over the whole filtered scope and is never bounded
    by the page. ``newest_comment_at`` is ``None`` when there are no comments in
    scope.
    """

    days: list[CommentCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_comments: int = Field(ge=0)
    by_reference: list[CommentReferenceCount] = Field(default_factory=list)
    newest_comment_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["CommentCalendar", "CommentCalendarDay"]
