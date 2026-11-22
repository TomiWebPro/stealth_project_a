"""Authoritative tag-domain overview contracts.

The tag screens need one compact snapshot for a "tags" dashboard card: whole-scope
index totals, the same per-project breakdown ``GET /tags/stats`` computes, the
most-used tag, newest-tag recency and a few newest tags from ``GET /tags/feed``.
Requesting those separately would mean two round trips and a chance of reading
them at different times; deriving the combined view on the backend — where
``ASSETS`` is authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative asset store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts, breakdown, most-used tag and recency describe the whole
filtered scope and are never bounded by ``recent_limit``; only ``recent_tags`` is
a bounded newest-first page. ``newest_tag_at`` is ``None`` when the scope holds no
live tagged asset. An optional ``project_id`` narrows the entire snapshot to one
project (an unknown project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/tagDomainOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .tag_feed import TagFeedItem
from .tag_stats import TagProjectCount


class TagDomainOverviewCounts(ContractModel):
    """Whole-scope tag-index totals derived from the authoritative asset store."""

    total_tags: int = Field(ge=0)
    tagged_assets: int = Field(ge=0)
    total_assignments: int = Field(ge=0)
    most_used_count: int = Field(ge=0)


class TagDomainOverview(ContractModel):
    """A tag-domain dashboard snapshot from the authoritative asset store.

    ``counts``, ``by_project``, ``most_used_tag`` and ``newest_tag_at`` describe
    the whole filtered scope and agree with ``GET /tags/stats`` and ``GET /tags``;
    ``recent_tags`` is a bounded newest-first page from ``GET /tags/feed``.
    """

    counts: TagDomainOverviewCounts
    by_project: list[TagProjectCount] = Field(default_factory=list)
    recent_tags: list[TagFeedItem] = Field(default_factory=list)
    most_used_tag: str | None = None
    newest_tag_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "TagDomainOverview",
    "TagDomainOverviewCounts",
]
