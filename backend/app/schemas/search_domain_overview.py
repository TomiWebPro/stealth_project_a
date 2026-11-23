"""Authoritative search-domain overview contracts.

The search UX needs one compact snapshot combining the aggregate view
``GET /search/stats`` computes with the newest-first rows ``GET /search/feed``
projects. Requesting those separately means two round trips and a chance of
reading them at different times; deriving the combined view on the backend —
where the authoritative project/asset/conversation stores live — keeps every
client reading the same numbers.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to drift and removing the router leaves no collection behind.
The count, breakdown and recency signal always describe the whole filtered scope
and are never bounded by ``recent_limit``; only ``recent_documents`` is a bounded
newest-first page. ``newest_document_at`` is ``None`` when the scope holds no
documents. Soft-deleted assets are excluded exactly as ``/search`` does. An
optional ``project_id`` narrows the entire snapshot to one project (an unknown
project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/searchDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .search_feed import SearchFeedItem
from .search_stats import SearchKindCount


class SearchDomainOverviewCounts(ContractModel):
    """Whole-scope searchable-document total derived from the authoritative stores."""

    total_documents: int = Field(ge=0)


class SearchDomainOverview(ContractModel):
    """A search-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_kind`` and ``newest_document_at`` describe the whole filtered
    scope and agree with ``GET /search/stats``; ``recent_documents`` is a bounded
    newest-first page from ``GET /search/feed``.
    """

    counts: SearchDomainOverviewCounts
    by_kind: list[SearchKindCount] = Field(default_factory=list)
    recent_documents: list[SearchFeedItem] = Field(default_factory=list)
    newest_document_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "SearchDomainOverview",
    "SearchDomainOverviewCounts",
]
