"""Authoritative tag feed contracts.

``GET /tags`` answers "which tags exist and how often are they used" (most-used
first), ``GET /tags/stats`` describes the whole index and ``GET /tags/{tag}/
overview`` describes one tag. ``GET /tags/feed`` complements them with a bounded,
newest-first, browsable view of distinct tags: which tags were most recently
applied to a live asset, how many distinct live assets carry each one and across
how many projects.

Everything is computed fresh from the authoritative ``ASSETS`` collection on every
call — the same store ``/tags`` facets, ``/tags/stats`` aggregates and
``/tags/{tag}/overview`` projects (no second index to drift). Deleted assets are
excluded and a tag repeated on one asset counts once (tag matching is exact and
case-sensitive), so each row's ``asset_count`` equals that tag's ``/tags`` facet
count. Ordering is by descending ``newest_asset_at`` with a case-insensitive tag
tie-break, giving a byte-for-byte identical wire shape across both storage
adapters. ``total`` counts every tag in scope before the ``limit`` page. An
optional ``project_id`` narrows the same derivation to one project; invalid ids
or ``limit`` use the shared 422 envelope at the router.

Mirrored in ``frontend/src/types/tagFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp


class TagFeedItem(ContractModel):
    """One distinct tag projected from the authoritative asset store."""

    tag: NonEmptyStr
    asset_count: int = Field(ge=0)
    project_count: int = Field(ge=0)
    newest_asset_at: Timestamp


class TagFeed(ContractModel):
    """A bounded, newest-first page of tags with a whole-scope total.

    ``total`` counts every tag in scope before paging. ``items`` holds at most
    ``limit`` entries ordered by descending ``newest_asset_at`` with a stable
    case-insensitive tag tie-break.
    """

    items: list[TagFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "TagFeed",
    "TagFeedItem",
]
