"""Authoritative cross-domain search autocomplete contracts.

The desktop quick-finder needs a *compact* suggestion list as the user types:
just an entity kind, stable id, display label, optional secondary label and a
match score — not the full ``SearchResult`` payload. ``GET /search`` already
derives ranked matches from the authoritative stores; this endpoint reuses that
exact ranking so a suggestion can never disagree with the full result it expands
into. There is no second index and removing the router leaves no collection
behind.

Suggestions are derived fresh from the authoritative project/asset/conversation
stores on every call (soft-deleted assets excluded, like ``/search``), ordered
by descending score with the same deterministic kind/insertion tie-breaks as the
full search, and bounded by ``limit`` while ``total`` counts every match in
scope before the page is applied.

Mirrored in ``frontend/src/types/searchSuggest.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr
from .search import SearchResultKind


class SearchSuggestItem(ContractModel):
    """One compact autocomplete suggestion. ``id`` is stable across refetches."""

    kind: SearchResultKind
    id: UUID
    label: NonEmptyStr
    sublabel: str | None = None
    score: float = Field(ge=0.0, le=1.0, default=0.0)


class SearchSuggestResponse(ContractModel):
    """Ranked, best-first autocomplete suggestions for one query.

    ``total`` counts every match in scope before the bounded ``suggestions``
    page is applied; a blank query yields an empty page and a zero total.
    """

    query: NonEmptyStr
    suggestions: list[SearchSuggestItem] = Field(default_factory=list)
    total: int = Field(ge=0)


__all__ = [
    "SearchSuggestItem",
    "SearchSuggestResponse",
]
