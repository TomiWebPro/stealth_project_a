"""Authoritative search-index feed contracts.

``GET /search/feed`` is a newest-first, workspace-wide view of the searchable
documents derived fresh from the authoritative project/asset/conversation stores
— the same stores ``SearchRepository`` queries and ``SearchStatsRepository``
aggregates — so there is no second index and no cached feed to drift. It
complements ``GET /search`` (ranked matches for a query) and ``GET /search/stats``
(an aggregate snapshot) by projecting every searchable document with its display
identity and joined project name.

Soft-deleted assets are excluded exactly as ``/search`` and ``/search/stats`` do,
so the feed and the snapshot can never disagree about what is searchable.
``SearchFeed`` carries a whole-scope ``total`` counted before the ``limit`` page
is applied, so a browser can show both the feed depth and a bounded page in a
single call. Optional ``project_id`` and ``kind`` filters narrow the same
derivation; an unknown project uses the shared 404 envelope at the router.

Mirrored in ``frontend/src/types/searchFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .search import SearchResultKind


class SearchFeedItem(ContractModel):
    """One searchable document projected from an authoritative store."""

    kind: SearchResultKind
    id: UUID
    title: str
    subtitle: str | None = None
    project_id: UUID | None = None
    project_name: str | None = None
    updated_at: Timestamp


class SearchFeed(ContractModel):
    """A bounded, newest-first page of searchable documents with a total.

    ``total`` counts every document in scope before paging. ``items`` holds at
    most ``limit`` entries in descending ``(updated_at, kind, id)`` order.
    """

    items: list[SearchFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "SearchFeed",
    "SearchFeedItem",
]
