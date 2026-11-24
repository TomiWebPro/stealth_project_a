"""Authoritative workspace tag-board contracts.

``GET /tags/feed`` gives a deterministic newest-first page of distinct tags,
``GET /tags/stats`` the shape of the whole tag index and
``GET /tags/{tag}/overview`` one tag's counts. A tag management table needs the
per-tag view of *every* tag in one bounded page; requesting those views one by
one would be an N+1 round-trip risk and could read them at different times. This
snapshot fills that gap: one page of per-tag rows, each reusing the canonical
single-tag overview derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative asset store on every call:
there is no second index to maintain and removing the router leaves no
collection behind. ``total`` counts every tag in scope before the ``limit``
page, and the ``by_project`` breakdown reuses the canonical ``TagProjectCount``
wire shape ``/tags/stats`` emits, so the board agrees with that snapshot for the
same optional ``project_id`` scope. The optional filter narrows only the
breakdown (the same precedent as ``location``/``status`` on the capability
board); the tag list, each row's counts and ``total`` stay unfiltered so they
agree with ``/tags/feed`` and ``/tags/{tag}/overview``.

Mirrors ``frontend/src/types/workspaceTags.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .tag_overview import TagOverviewCounts
from .tag_stats import TagProjectCount


class WorkspaceTagRow(ContractModel):
    """One tag in the workspace board, derived from authoritative stores."""

    tag: NonEmptyStr
    asset_count: int = Field(ge=0)
    project_count: int = Field(ge=0)
    newest_asset_at: Timestamp
    counts: TagOverviewCounts


class WorkspaceTagBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-tag snapshots.

    ``total`` counts every tag before paging; ``by_project`` counts asset-tag
    assignments (matching ``/tags/stats``) and only the ``tags`` list is bounded
    by ``limit``. Optional ``project_id`` narrows only ``by_project``.
    """

    tags: list[WorkspaceTagRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_project: list[TagProjectCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceTagBoard", "WorkspaceTagRow"]
