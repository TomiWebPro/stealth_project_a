"""Authoritative message feed repository.

The feed is derived fresh from the ``MESSAGES``, ``CONVERSATIONS`` and
``PROJECTS`` collections — the same authoritative stores the conversation
routers read and write — so it can never drift from what actually exists. There
is no persisted feed or second index: removing the router leaves no collection
behind.

A message is joined to its parent conversation for conversation title and project
attribution. Messages whose conversation is missing are skipped so the feed never
exposes a dangling reference; a conversation whose project is missing keeps a
stable "Unknown project" display name, matching ``/conversations/feed``. Body
previews are whitespace-normalised and truncated with the same rule as the
conversation-feed excerpt so the two views cannot disagree. Ordering is by
descending ``(created_at, message_id)`` — a stable tie-break that is identical
across the in-memory and SQLite adapters. ``total`` counts the whole filtered
feed before the ``limit`` page. Unknown ``conversation_id``/``project_id`` raise
``NotFoundError`` for the shared 404 envelope; bounds are validated at the
router (shared 422 envelope).

Mirrors ``frontend/src/types/messageFeed.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.conversation import Conversation, Message, MessageRole
from ..schemas.message_feed import MessageFeed, MessageFeedItem
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .conversations import ConversationRepository
from .projects import ProjectRepository

_UNKNOWN_PROJECT_NAME = "Unknown project"
_PREVIEW_CHARS = 160


def _preview(content: str) -> str:
    """Return a trimmed single-line preview of a message body."""
    cleaned = " ".join(content.split())
    return cleaned if len(cleaned) <= _PREVIEW_CHARS else cleaned[:_PREVIEW_CHARS] + "…"


class MessageFeedRepository(BaseRepository):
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

    def feed(
        self,
        *,
        conversation_id: UUID | None = None,
        project_id: UUID | None = None,
        role: MessageRole | None = None,
        limit: int = 50,
    ) -> MessageFeed:
        """Build the newest-first message feed, optionally scoped to a conversation/project/role.

        ``total`` counts every message in scope before the ``limit`` page is
        applied. ``items`` holds at most ``limit`` entries in descending recency
        order with a stable message-id tie-break.
        """
        if conversation_id is not None:
            # Unknown-but-well-formed id uses the shared 404 envelope.
            self.conversations.get_or_raise(conversation_id)
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        project_names = {
            project.id: project.name
            for project in self._load_all(Collections.PROJECTS, Project)
        }
        conversation_map = {
            conversation.id: conversation
            for conversation in self._load_all(Collections.CONVERSATIONS, Conversation)
        }

        items: list[MessageFeedItem] = []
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
            items.append(
                MessageFeedItem(
                    message_id=message.id,
                    conversation_id=conversation.id,
                    conversation_title=conversation.title,
                    project_id=conversation.project_id,
                    project_name=project_names.get(
                        conversation.project_id, _UNKNOWN_PROJECT_NAME
                    ),
                    role=message.role,
                    status=message.status,
                    content_preview=_preview(message.content),
                    attachment_count=len(message.attachments),
                    operation_id=message.operation_id,
                    created_at=message.created_at,
                )
            )

        items.sort(key=lambda item: (item.created_at, str(item.message_id)), reverse=True)

        return MessageFeed(
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["MessageFeedRepository", "_UNKNOWN_PROJECT_NAME", "_preview"]
