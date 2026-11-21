"""Authoritative asset tag statistics contracts.

The tag facet index (``GET /tags``) and the single-tag view
(``GET /tags/{tag}/overview``) answer "which tags exist" and "what does one tag
look like". This snapshot answers "what is the shape of the whole tag index":
how many distinct tags exist, how many live assets are tagged, how many distinct
asset-to-tag assignments there are, the most-used tag and per-project activity.

Everything is computed fresh from the authoritative asset store on every call —
the same collection ``/tags`` facets and ``/assets/feed`` projects (no second
index to drift). Deleted assets are excluded and, as in ``/tags``, a tag repeated
on one asset counts once (tag matching is case-sensitive and exact).
``total_tags`` equals the ``/tags`` index total and ``total_assignments`` equals
the sum of its facet counts, so the two views cannot disagree. An optional
``project_id`` narrows the same derivation to one project; ``by_project`` is
deterministically ordered so the wire shape is identical across backends.

Mirrored in ``frontend/src/types/tagStats.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp


class TagProjectCount(ContractModel):
    """Tag activity for one project."""

    project_id: UUID
    tags: int = Field(ge=0)
    tagged_assets: int = Field(ge=0)
    assignments: int = Field(ge=0)


class TagStats(ContractModel):
    """Tag-index metrics derived from the authoritative asset store.

    ``tagged_assets`` counts live assets carrying at least one tag and
    ``total_assignments`` counts distinct ``(asset, tag)`` pairs. ``most_used_tag``
    is the highest-count tag with a stable lexical tie-break, or ``None`` when no
    live asset is tagged. ``by_project`` only lists projects with at least one
    tagged asset and is ordered by descending assignments then project id.
    """

    total_tags: int = Field(ge=0)
    tagged_assets: int = Field(ge=0)
    total_assignments: int = Field(ge=0)
    average_tags_per_asset: float = Field(ge=0.0, default=0.0)
    most_used_tag: str | None = None
    most_used_count: int = Field(ge=0)
    by_project: list[TagProjectCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["TagProjectCount", "TagStats"]
