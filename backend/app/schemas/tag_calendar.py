"""Authoritative tag calendar contracts.

``GET /tags`` facets, ``GET /tags/stats`` and ``GET /tags/feed`` answer "which
tags exist", "what is the shape of the index" and "which tags were most recently
applied". None of them groups tags into calendar days — the shape a heatmap or
"daily tagging activity" panel needs. This snapshot fills that gap: each distinct
tag is bucketed by the UTC day its newest live asset was tagged, with a per-project
breakdown, plus whole-scope totals and newest-tag recency.

Everything is computed fresh from the same authoritative derivation as
``GET /tags/feed`` on every call (no second index to drift; removing the router
leaves no collection behind). Deleted assets are excluded and a tag repeated on
one asset counts once (exact, case-sensitive matching), matching the other tag
views, so ``total_tags`` equals the ``/tags`` index total. Only days that actually
contain tags are returned — a client can map them onto a calendar grid where
absent days have zero activity — ordered newest-first by ISO date so the page is
deterministic across the in-memory and SQLite adapters. ``total`` (active days),
``total_tags`` and ``by_project`` describe the whole filtered scope before the
``limit`` page.

Mirrors ``frontend/src/types/tagCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp


class TagCalendarProjectCount(ContractModel):
    """Tags last applied on a day, attributed to one project."""

    project_id: UUID
    tags: int = Field(ge=0)


class TagCalendarDay(ContractModel):
    """Tags last applied on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_project: list[TagCalendarProjectCount] = Field(default_factory=list)


class TagCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope tag totals.

    ``total`` is the number of distinct active days and ``total_tags`` the number
    of distinct tags in scope, both before the ``limit`` page. ``by_project`` is
    a deterministic breakdown over the whole filtered scope and is never bounded
    by the page. ``newest_tag_at`` is ``None`` when there are no tags in scope.
    """

    days: list[TagCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_tags: int = Field(ge=0)
    by_project: list[TagCalendarProjectCount] = Field(default_factory=list)
    newest_tag_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["TagCalendar", "TagCalendarDay", "TagCalendarProjectCount"]
