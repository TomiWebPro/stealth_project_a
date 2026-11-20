"""Authoritative single searchable-document overview contracts.

The cross-domain search (``schemas/search``) derives project/asset/conversation
matches from the authoritative stores, ``GET /search/stats`` aggregates that
searchable document set and ``GET /search/feed`` projects every document — but
none offers a view of one individual document with its joined project context.
This snapshot fills that gap: the document identity/display fields, a single
project-scoped count block reusing the canonical ``SearchKindCount`` buckets plus
a workspace-wide context total, and a bounded newest-first page of sibling
documents from the same project reusing the canonical ``SearchFeedItem`` shape.

Everything is computed fresh from the same feed derivation as ``/search/feed``
on every call: there is no second index to drift and removing the router leaves
no collection behind. The ``by_kind`` buckets and totals use the exact same
derivation as ``/search/stats`` (scoped to the document's project), so the
overview cannot disagree with that snapshot. ``counts`` describe whole scopes and
are never bounded by ``recent_limit``; the sibling page is bounded and newest-first
with a deterministic ``(updated_at, kind, id)`` tie-break. Soft-deleted assets are
excluded exactly as ``/search``, ``/search/stats`` and ``/search/feed`` do.

Mirrors ``frontend/src/types/searchOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .search import SearchResultKind
from .search_feed import SearchFeedItem
from .search_stats import SearchKindCount


class SearchOverviewCounts(ContractModel):
    """Searchable-document totals for one document's project, plus workspace context."""

    project_documents: int = Field(ge=0)
    workspace_documents: int = Field(ge=0)
    by_kind: list[SearchKindCount] = Field(default_factory=list)


class SearchOverview(ContractModel):
    """A single searchable-document snapshot: identity, counts and recent siblings.

    ``counts`` are scoped to the viewed document's project (``workspace_documents``
    is the whole-workspace total) and are never bounded by ``recent_limit``.
    ``recent_documents`` is newest-first within that project and bounded by the page.
    """

    kind: SearchResultKind
    id: UUID
    title: str
    subtitle: str | None = None
    project_id: UUID | None = None
    project_name: str | None = None
    updated_at: Timestamp
    counts: SearchOverviewCounts
    recent_documents: list[SearchFeedItem] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "SearchOverview",
    "SearchOverviewCounts",
]
