"""Authoritative search-document calendar contracts.

``GET /search/feed`` projects every searchable document newest-first and
``GET /search/stats`` aggregates them, but neither groups documents into calendar
days — the shape a "daily indexing activity" heatmap needs. This snapshot fills
that gap: searchable documents are bucketed by the UTC calendar day of their
``updated_at``, each day carrying a zero-filled per-kind breakdown, plus
whole-scope totals and newest-document recency.

Everything is derived fresh from the same authoritative search-feed derivation
as ``GET /search/feed`` on every call (no second index to drift; removing the
router leaves no collection behind). ``by_kind`` reuses the canonical
``SearchKindCount`` from ``/search/stats`` so the two views cannot disagree.
Soft-deleted assets are excluded exactly as ``/search`` and ``/search/feed`` do,
so the feed, the snapshot and this daily view can never disagree about what is
searchable. Only days that actually contain documents are returned — a client
can map them onto a calendar grid where absent days have zero activity — and
they are ordered newest-first by ISO date so the page is deterministic across
the in-memory and SQLite adapters. ``total`` (active days), ``total_documents``
and ``by_kind`` describe the whole filtered scope before the ``limit`` page.

Optional ``project_id``/``kind`` scopes narrow the same derivation; an unknown
project uses the shared 404 envelope, while malformed ids / invalid filters use
the shared 422 envelope at the router.

Mirrored in ``frontend/src/types/searchCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .search_stats import SearchKindCount


class SearchCalendarDay(ContractModel):
    """Searchable documents with the same UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_kind: list[SearchKindCount] = Field(default_factory=list)


class SearchCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope document totals.

    ``total`` is the number of distinct active days and ``total_documents`` the
    number of searchable documents in scope, both before the ``limit`` page.
    ``by_kind`` is a zero-filled breakdown over the whole filtered scope and is
    never bounded by the page. ``newest_document_at`` is ``None`` when there are
    no documents in scope.
    """

    days: list[SearchCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_documents: int = Field(ge=0)
    by_kind: list[SearchKindCount] = Field(default_factory=list)
    newest_document_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["SearchCalendar", "SearchCalendarDay"]
