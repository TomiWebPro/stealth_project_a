"""Authoritative workspace message-board repository.

The board reuses the canonical single-message derivation so it cannot drift:
``MessageOverviewRepository.overview`` supplies each row's identity, conversation
and project context, message position and whole-conversation counts. Rows are
paged from the same authoritative ``MESSAGES`` feed ``MessageFeedRepository.feed``
(backing ``/messages/feed`` and ``/messages/stats``) reads; the zero-filled role
breakdown uses the canonical ``MessageRole`` literal and ``RoleMessageCount`` wire
shape as ``/messages/stats``. All reads are fresh on every call — there is no
second index to maintain and removing the router leaves no collection behind.

Messages arrive newest-first with a deterministic ``(created_at, message_id)``
tie-break from the authoritative feed (orphans with a missing conversation are
skipped). ``total`` and the zero-filled ``by_role`` breakdown count the whole
filtered scope before the ``limit`` page. Filters and ``limit`` are validated at
the router (shared 422 envelope); an unknown ``project_id`` raises ``NotFoundError``
for the shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation import MessageRole
from ..schemas.conversation_stats import RoleMessageCount
from ..schemas.workspace_messages import WorkspaceMessageBoard, WorkspaceMessageRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .message_feed import MessageFeedRepository
from .message_overview import MessageOverviewRepository

_ROLES = tuple(get_args(MessageRole))
# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every derived message in the filtered scope.
_ALL_MESSAGES = 10**9


class WorkspaceMessagesRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        message_feed: MessageFeedRepository,
        message_overview: MessageOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.message_feed = message_feed
        self.message_overview = message_overview

    def board(
        self,
        *,
        role: MessageRole | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceMessageBoard:
        """Build a fresh, per-message snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /messages/feed or /messages/stats. Unbounded here; the router bounds `limit`.
        feed = self.message_feed.feed(
            project_id=project_id, role=role, limit=_ALL_MESSAGES
        )
        items = feed.items

        role_counts = Counter(item.role for item in items)
        by_role = [
            RoleMessageCount(role=current, count=role_counts.get(current, 0))
            for current in _ROLES
        ]

        rows: list[WorkspaceMessageRow] = []
        for item in items[:limit]:
            # Reuse the canonical single-message derivation so each row agrees with
            # GET /conversations/{conversation_id}/messages/{message_id}/overview.
            # recent_limit=0 avoids materialising the sibling page (which is not part
            # of a board row).
            overview = self.message_overview.overview(
                item.conversation_id, item.message_id, recent_limit=0
            )
            rows.append(
                WorkspaceMessageRow(
                    message_id=overview.message_id,
                    conversation_id=overview.conversation_id,
                    conversation_title=overview.conversation_title,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    role=overview.role,
                    content=overview.content,
                    status=overview.status,
                    position=overview.position,
                    attachments=overview.attachments,
                    operation_id=overview.operation_id,
                    created_at=overview.created_at,
                    counts=overview.counts,
                )
            )

        return WorkspaceMessageBoard(
            messages=rows,
            total=feed.total,
            by_role=by_role,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceMessagesRepository"]
