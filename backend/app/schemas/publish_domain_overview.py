"""Authoritative publish-domain overview contracts.

The deliverables screen needs one compact snapshot for a "publishing" dashboard
card: whole-scope published-asset and delivered-byte totals, the same by-version
and per-project breakdowns ``GET /publishes/stats`` computes, publish recency,
and a few newest published deliverables from ``GET /publishes/feed``. Requesting
those separately would mean two round trips and a chance of reading them at
different times; deriving the combined view on the backend — where publish
receipts inside assets are authoritative — keeps every client reading the same
numbers.

Everything is computed fresh from the authoritative asset store on every call:
there is no second index to drift and removing the router leaves no collection
behind. Soft-deleted assets and assets without a well-formed receipt are
excluded, so the counts and the per-project/per-version breakdowns cannot
disagree. The counts, breakdowns and recency describe the whole filtered scope
and are never bounded by ``recent_limit``; only ``recent_publishes`` is a bounded
newest-first page. ``newest_published_at`` is ``None`` when the scope holds no
publications. An optional ``project_id`` narrows the entire snapshot to one
project (an unknown project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/publishDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .publish_feed import PublishFeedItem
from .publish_stats import PublishProjectCount, PublishVersionCount


class PublishDomainOverviewCounts(ContractModel):
    """Whole-scope publish totals derived from the authoritative asset store."""

    total_published: int = Field(ge=0)
    total_bytes: int = Field(ge=0)


class PublishDomainOverview(ContractModel):
    """A publishing-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_version``, ``by_project`` and ``newest_published_at``
    describe the whole filtered scope and agree with ``GET /publishes/stats``;
    ``recent_publishes`` is a bounded newest-first page from ``GET /publishes``.
    """

    counts: PublishDomainOverviewCounts
    by_version: list[PublishVersionCount] = Field(default_factory=list)
    by_project: list[PublishProjectCount] = Field(default_factory=list)
    recent_publishes: list[PublishFeedItem] = Field(default_factory=list)
    newest_published_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "PublishDomainOverview",
    "PublishDomainOverviewCounts",
]
