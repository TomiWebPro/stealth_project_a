"""Authoritative comment-domain overview contracts.

The collaboration/comment screens need one compact snapshot for a "comments"
dashboard card: whole-scope comment/author/project totals, the same zero-filled
reference/per-project/per-author breakdowns ``GET /comments/stats`` computes,
newest-comment recency, and a few newest comments from ``GET /comments/feed``.
Requesting those separately would mean two round trips and a chance of reading
them at different times; deriving the combined view on the backend — where
``COMMENTS`` is authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative comment store on every
call: there is no second index to drift and removing the router leaves no
collection behind. The counts, breakdowns and recency describe the whole
filtered scope and are never bounded by ``recent_limit``; only
``recent_comments`` is a bounded newest-first page. ``newest_comment_at`` is
``None`` when the scope holds no comments. An optional ``project_id`` narrows
the entire snapshot to one project (an unknown project uses the shared 404
envelope).

Mirrored in ``frontend/src/types/commentDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .comment_feed import CommentFeedItem
from .comment_stats import CommentAuthorCount, CommentProjectCount, CommentReferenceCount
from .common import ContractModel, Timestamp


class CommentDomainOverviewCounts(ContractModel):
    """Whole-scope comment totals derived from the authoritative comment store."""

    total_comments: int = Field(ge=0)
    total_authors: int = Field(ge=0)
    total_projects: int = Field(ge=0)


class CommentDomainOverview(ContractModel):
    """A comment-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_reference``, ``by_project``, ``by_author`` and
    ``newest_comment_at`` describe the whole filtered scope and agree with
    ``GET /comments/stats``; ``recent_comments`` is a bounded newest-first page
    from ``GET /comments/feed``.
    """

    counts: CommentDomainOverviewCounts
    by_reference: list[CommentReferenceCount] = Field(default_factory=list)
    by_project: list[CommentProjectCount] = Field(default_factory=list)
    by_author: list[CommentAuthorCount] = Field(default_factory=list)
    recent_comments: list[CommentFeedItem] = Field(default_factory=list)
    newest_comment_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "CommentDomainOverview",
    "CommentDomainOverviewCounts",
]
