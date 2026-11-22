"""Authoritative comment-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``CommentStatsRepository.stats`` supplies the whole-scope comment/author/project
totals, the zero-filled reference/per-project/per-author breakdowns and the
recency signal, while ``CommentFeedRepository.feed`` supplies the bounded
newest-first recent comments (with joined project names). Both read the same
``COMMENTS`` collection, so there is no second index to maintain and removing
this router leaves no collection behind.

Only ``recent_comments`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/commentDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.comment_domain_overview import (
    CommentDomainOverview,
    CommentDomainOverviewCounts,
)
from ..schemas.common import utcnow
from .base import BaseRepository
from .comment_feed import CommentFeedRepository
from .comment_stats import CommentStatsRepository


class CommentDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: CommentStatsRepository,
        feed: CommentFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        project_id: UUID | None = None,
        recent_limit: int = 5,
    ) -> CommentDomainOverview:
        """Build a fresh comment snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # COMMENTS store; the feed returns newest-first (created_at, comment_id)
        # with a stable id tie-break.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return CommentDomainOverview(
            counts=CommentDomainOverviewCounts(
                total_comments=stats.total_comments,
                total_authors=stats.total_authors,
                total_projects=stats.total_projects,
            ),
            by_reference=stats.by_reference,
            by_project=stats.by_project,
            by_author=stats.by_author,
            recent_comments=feed.items,
            newest_comment_at=stats.newest_comment_at,
            generated_at=self.clock(),
        )


__all__ = ["CommentDomainOverviewRepository"]
