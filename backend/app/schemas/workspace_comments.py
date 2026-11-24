"""Authoritative workspace comment-board contracts.

``GET /comments/feed`` gives a newest-first stream of comments and
``GET /comments/{id}/overview`` gives one comment's identity/context/activity.
A collaboration table needs the per-comment view of *every* comment in one
bounded page; requesting those views one by one would be an N+1 round-trip risk
and could read them at different times. This snapshot fills that gap: one
filterable, newest-first page of per-comment rows, each reusing the canonical
single-comment overview derivation so the board cannot drift from
``/comments/{id}/overview``.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. ``total`` and the zero-filled ``by_reference`` breakdown describe the
whole filtered scope and are never bounded by ``limit``; only ``comments`` is a
bounded page. ``by_reference`` buckets comments by their canonical reference
category over the ``CommentReference`` order, matching ``/comments/stats``.

Mirrors ``frontend/src/types/workspaceComments.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .comment_overview import CommentOverviewCounts
from .comment_stats import CommentReference, CommentReferenceCount
from .common import ContractModel, Timestamp


class WorkspaceCommentRow(ContractModel):
    """One comment in the workspace board, derived from the authoritative stores."""

    comment_id: UUID
    project_id: UUID
    project_name: str
    asset_id: UUID | None = None
    author_id: UUID
    body: str
    created_at: Timestamp
    reference: CommentReference
    counts: CommentOverviewCounts


class WorkspaceCommentBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-comment snapshots.

    ``total`` and ``by_reference`` describe the whole filtered scope (after the
    optional reference/project filters); only ``comments`` is narrowed by
    ``limit``. The reference breakdown is zero-filled over the canonical comment
    reference categories and buckets each comment by its reference category.
    """

    comments: list[WorkspaceCommentRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_reference: list[CommentReferenceCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceCommentBoard", "WorkspaceCommentRow"]
