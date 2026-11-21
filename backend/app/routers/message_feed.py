"""Authoritative message feed endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_message_feed_repository
from ..repositories.message_feed import MessageFeedRepository
from ..schemas.conversation import MessageRole
from ..schemas.message_feed import MessageFeed

router = APIRouter(tags=["conversations", "feed"])


@router.get("/messages/feed", response_model=MessageFeed)
def message_feed(
    feed: Annotated[MessageFeedRepository, Depends(get_message_feed_repository)],
    conversation_id: Annotated[
        UUID | None, Query(description="Scope to one conversation")
    ] = None,
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    role: Annotated[
        MessageRole | None, Query(description="Filter by message role")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="Maximum feed items to return"),
    ] = 50,
) -> MessageFeed:
    """Return the newest messages across the workspace in deterministic order.

    A bounded projection of the authoritative conversation/message stores: each
    row carries message identity/content preview plus joined conversation and
    project context. ``total`` counts all messages in scope before the ``limit``
    page. Unknown ``conversation_id``/``project_id`` use the shared 404 envelope;
    a malformed id, invalid ``role`` or out-of-range ``limit`` uses the shared 422
    envelope.
    """
    return feed.feed(
        conversation_id=conversation_id,
        project_id=project_id,
        role=role,
        limit=limit,
    )


__all__ = ["router"]
