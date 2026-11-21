"""Authoritative message statistics repository.

Statistics are derived from the authoritative ``MESSAGES``, ``CONVERSATIONS`` and
``PROJECTS`` collections on every call — the same stores the conversation routers
read and write — so the snapshot can never drift from what actually exists. There
is no persisted index: removing the router leaves no collection behind.

A message is joined to its parent conversation for project attribution; orphan
messages (missing conversation) are skipped so the snapshot agrees with
``/messages/feed``. Optional filters narrow one derivation: an unknown
``conversation_id``/``project_id`` raises ``NotFoundError`` for the shared 404
envelope, while an invalid role/status is rejected at the router (shared 422
envelope). ``by_role``/``by_status`` reuse the canonical zero-filled buckets from
``/conversations/stats`` so the two views cannot disagree.

Mirrors ``frontend/src/types/messageStats.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.conversation import Conversation, Message, MessageRole, MessageStatus
from ..schemas.conversation_stats import RoleMessageCount, StatusMessageCount
from ..schemas.message_stats import ConversationMessageCount, MessageStats
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .conversations import ConversationRepository
from .projects import ProjectRepository

_ROLES = tuple(get_args(MessageRole))
_STATUSES = tuple(get_args(MessageStatus))


class MessageStatsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        conversations: ConversationRepository,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.conversations = conversations
        self.projects = projects

    def stats(
        self,
        *,
        conversation_id: UUID | None = None,
        project_id: UUID | None = None,
        role: MessageRole | None = None,
        status: MessageStatus | None = None,
    ) -> MessageStats:
        """Build fresh message metrics, optionally narrowed to one slice."""
        if conversation_id is not None:
            self.conversations.get_or_raise(conversation_id)
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        conversation_map = {
            conversation.id: conversation
            for conversation in self._load_all(Collections.CONVERSATIONS, Conversation)
        }

        scoped: list[tuple[Message, Conversation]] = []
        for message in self._load_all(Collections.MESSAGES, Message):
            conversation = conversation_map.get(message.conversation_id)
            if conversation is None:
                # Orphan message: no parent conversation to attribute — skip.
                continue
            if conversation_id is not None and message.conversation_id != conversation_id:
                continue
            if project_id is not None and conversation.project_id != project_id:
                continue
            if role is not None and message.role != role:
                continue
            if status is not None and message.status != status:
                continue
            scoped.append((message, conversation))

        role_counts: Counter[str] = Counter(message.role for message, _ in scoped)
        status_counts: Counter[str] = Counter(message.status for message, _ in scoped)
        by_role = [
            RoleMessageCount(role=role, count=role_counts.get(role, 0)) for role in _ROLES
        ]
        by_status = [
            StatusMessageCount(status=status, count=status_counts.get(status, 0))
            for status in _STATUSES
        ]

        conversation_counts: Counter[UUID] = Counter()
        conversation_titles: dict[UUID, str] = {}
        project_ids: set[UUID] = set()
        for message, conversation in scoped:
            conversation_counts[conversation.id] += 1
            conversation_titles[conversation.id] = conversation.title
            project_ids.add(conversation.project_id)
        by_conversation = [
            ConversationMessageCount(
                conversation_id=conversation_id,
                conversation_title=conversation_titles[conversation_id],
                count=count,
            )
            for conversation_id, count in sorted(
                conversation_counts.items(), key=lambda pair: (-pair[1], str(pair[0]))
            )
        ]

        total = len(scoped)
        total_attachments = sum(len(message.attachments) for message, _ in scoped)
        average_length = (
            round(sum(len(message.content) for message, _ in scoped) / total, 3)
            if total
            else 0.0
        )
        newest_message_at = max((message.created_at for message, _ in scoped), default=None)

        return MessageStats(
            total=total,
            total_conversations=len(conversation_counts),
            total_projects=len(project_ids),
            by_role=by_role,
            by_status=by_status,
            by_conversation=by_conversation,
            total_attachments=total_attachments,
            average_content_length=average_length,
            newest_message_at=newest_message_at,
            generated_at=self.clock(),
        )


__all__ = ["MessageStatsRepository"]
