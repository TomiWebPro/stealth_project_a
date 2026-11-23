"""Authoritative workspace conversation-board repository.

The board reuses the canonical single-conversation derivation so it cannot drift:
``ConversationOverviewRepository.overview`` supplies each row's identity,
message counts and last-message preview, reading the same authoritative stores
this repository pages over. The zero-filled role breakdown uses the same
canonical ``MessageRole`` literal and ``RoleMessageCount`` type as
``ConversationStatsRepository`` so the buckets match ``/conversations/stats``.
All reads are fresh on every call — there is no second index to maintain and
removing the router leaves no collection behind.

Conversations are ordered by descending ``(updated_at, id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled role breakdown count the whole filtered scope before the ``limit``
page. Conversations are bucketed by their most recent message role (an empty
conversation has no role and contributes to no bucket). The optional filters and
``limit`` bound are validated at the router (shared 422 envelope); an unknown
``project_id`` raises ``NotFoundError`` for the shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation import Conversation, Message, MessageRole
from ..schemas.conversation_stats import RoleMessageCount
from ..schemas.workspace_conversations import (
    WorkspaceConversationBoard,
    WorkspaceConversationRow,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .conversation_overview import ConversationOverviewRepository
from .projects import ProjectRepository

_ROLES = get_args(MessageRole)


class WorkspaceConversationsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        conversation_overview: ConversationOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.conversation_overview = conversation_overview

    def board(
        self,
        *,
        role: MessageRole | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceConversationBoard:
        """Build a fresh, per-conversation snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        conversations = [
            conversation
            for conversation in self._load_all(Collections.CONVERSATIONS, Conversation)
            if (project_id is None or conversation.project_id == project_id)
        ]
        conversations.sort(
            key=lambda conversation: (conversation.updated_at, str(conversation.id)),
            reverse=True,
        )

        # A conversation's role bucket is the role of its most recent message;
        # conversations with no messages carry no bucket. Compute this once for
        # every conversation in scope so filtering, breakdown and rows agree.
        last_roles: dict[UUID, tuple[tuple, MessageRole]] = {}
        for message in self._load_all(Collections.MESSAGES, Message):
            current = last_roles.get(message.conversation_id)
            stored = (message.created_at, str(message.id))
            if current is None or stored > current[0]:
                last_roles[message.conversation_id] = (stored, message.role)

        role_of = {
            conversation_id: value[1] for conversation_id, value in last_roles.items()
        }

        if role is not None:
            conversations = [
                conversation
                for conversation in conversations
                if role_of.get(conversation.id) == role
            ]

        role_counts = Counter(role_of.get(conversation.id) for conversation in conversations)
        by_role = [
            RoleMessageCount(role=current, count=role_counts.get(current, 0))
            for current in _ROLES
        ]

        rows: list[WorkspaceConversationRow] = []
        for conversation in conversations[:limit]:
            # Reuse the canonical single-conversation derivation so each row
            # agrees with GET /conversations/{id}/overview; its recent messages
            # are not part of a board row, so no per-row message page is requested.
            overview = self.conversation_overview.overview(
                conversation.id, recent_limit=0
            )
            rows.append(
                WorkspaceConversationRow(
                    conversation_id=overview.conversation_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    title=overview.title,
                    created_by=overview.created_by,
                    created_at=overview.created_at,
                    updated_at=overview.updated_at,
                    message_count=overview.message_count,
                    last_message_role=overview.last_message_role,
                    last_message_excerpt=overview.last_message_excerpt,
                    counts=overview.counts,
                )
            )

        return WorkspaceConversationBoard(
            conversations=rows,
            total=len(conversations),
            by_role=by_role,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceConversationsRepository"]
