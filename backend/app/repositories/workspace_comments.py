"""Authoritative workspace comment-board repository.

The board reuses the canonical single-comment derivation so it cannot drift:
``CommentOverviewRepository.overview`` supplies each row's identity, project
context, reference category and counts, reading the same authoritative
``COMMENTS`` store this repository pages over. The zero-filled reference
breakdown uses the same canonical ``CommentReference`` literal and
``CommentReferenceCount`` type as ``CommentStatsRepository`` so the buckets match
``/comments/stats``. All reads are fresh on every call — there is no second
index to maintain and removing the router leaves no collection behind.

Comments are ordered by descending ``(created_at, id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled reference breakdown count the whole filtered scope before the
``limit`` page. The optional filters and ``limit`` bound are validated at the
router (shared 422 envelope); an unknown ``project_id`` raises ``NotFoundError``
for the shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.comment_stats import CommentReference, CommentReferenceCount
from ..schemas.orchestration import Comment
from ..schemas.workspace_comments import (
    WorkspaceCommentBoard,
    WorkspaceCommentRow,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .comment_overview import CommentOverviewRepository
from .projects import ProjectRepository

_REFERENCES = get_args(CommentReference)
_ASSET_REFERENCE: CommentReference = "asset"


class WorkspaceCommentsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        comment_overview: CommentOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.comment_overview = comment_overview

    def board(
        self,
        *,
        reference: CommentReference | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceCommentBoard:
        """Build a fresh, per-comment snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        comments = [
            comment
            for comment in self._load_all(Collections.COMMENTS, Comment)
            if (project_id is None or comment.project_id == project_id)
        ]
        comments.sort(
            key=lambda comment: (comment.created_at, str(comment.id)),
            reverse=True,
        )

        # A comment's reference bucket is derived from its asset scope; compute
        # this once for every comment in scope so filtering, breakdown and rows
        # agree without re-deriving it per stage.
        reference_of = {
            comment.id: (
                _ASSET_REFERENCE if comment.asset_id is not None else "project"
            )
            for comment in comments
        }

        if reference is not None:
            comments = [
                comment
                for comment in comments
                if reference_of[comment.id] == reference
            ]

        reference_counts = Counter(reference_of[comment.id] for comment in comments)
        by_reference = [
            CommentReferenceCount(
                reference=current, count=reference_counts.get(current, 0)
            )
            for current in _REFERENCES
        ]

        rows: list[WorkspaceCommentRow] = []
        for comment in comments[:limit]:
            # Reuse the canonical single-comment derivation so each row agrees
            # with GET /comments/{id}/overview; its thread siblings are not part
            # of a board row, so no per-row recent page is requested.
            overview = self.comment_overview.overview(comment.id, recent_limit=0)
            rows.append(
                WorkspaceCommentRow(
                    comment_id=overview.comment_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    asset_id=overview.asset_id,
                    author_id=overview.author_id,
                    body=overview.body,
                    created_at=overview.created_at,
                    reference=overview.reference,
                    counts=overview.counts,
                )
            )

        return WorkspaceCommentBoard(
            comments=rows,
            total=len(comments),
            by_reference=by_reference,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceCommentsRepository"]
