"""Authoritative workspace search-board contracts.

``GET /search/feed`` gives a newest-first page of searchable documents,
``GET /search/{kind}/{document_id}/overview`` profiles a single one, and
``GET /search/stats`` gives the workspace-wide kind breakdown. A document
browsing table needs the per-document view of *every* document in one bounded
page; requesting those views one by one would be an N+1 round-trip risk and
could read them at different times. This snapshot fills that gap: one filterable
page of per-document rows, each carrying the joined project context and the
project-scoped count block reused from the single-document overview so the board
cannot drift from it.

Everything is computed fresh from the authoritative project/asset/conversation
stores on every call: there is no second index to maintain and removing the
router leaves no collection behind. Rows follow the canonical ``/search/feed``
descending ``(updated_at, kind, id)`` order and ``total`` counts every document
in the filtered scope before the bounded ``limit`` page. The zero-filled
``by_kind`` breakdown reuses the canonical ``SearchKindCount`` wire shape
``/search/stats`` uses, so it agrees with that snapshot for the same optional
``project_id`` scope; the optional ``kind`` filter narrows rows and ``total``
only. An unknown ``project_id`` uses the shared 404 envelope, matching the feed.

Mirrors ``frontend/src/types/workspaceSearch.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .search import SearchResultKind
from .search_feed import SearchFeedItem
from .search_overview import SearchOverviewCounts
from .search_stats import SearchKindCount


class WorkspaceSearchRow(ContractModel):
    """One searchable document in the workspace board, derived authoritatively."""

    kind: SearchResultKind
    id: UUID
    title: str
    subtitle: str | None = None
    project_id: UUID | None = None
    project_name: str | None = None
    updated_at: Timestamp
    counts: SearchOverviewCounts


class WorkspaceSearchBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-document snapshots.

    ``total`` counts every document in the filtered scope before paging. The
    zero-filled ``by_kind`` breakdown describes the whole ``project_id`` scope
    (matching ``/search/stats``); the optional ``kind`` filter narrows rows and
    ``total`` only. Only ``documents`` is bounded by ``limit``.
    """

    documents: list[WorkspaceSearchRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_kind: list[SearchKindCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceSearchBoard", "WorkspaceSearchRow"]
