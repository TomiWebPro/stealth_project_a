"""Authoritative message statistics endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_message_stats_repository
from ..repositories.message_stats import MessageStatsRepository
from ..schemas.conversation import MessageRole, MessageStatus
from ..schemas.message_stats import MessageStats

router = APIRouter(tags=["conversations", "stats"])


@router.get("/messages/stats", response_model=MessageStats)
def message_stats(
    stats: Annotated[MessageStatsRepository, Depends(get_message_stats_repository)],
    conversation_id: Annotated[UUID | None, Query(description="Scope to one conversation")] = None,
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    role: Annotated[MessageRole | None, Query(description="Filter to one message role")] = None,
    status: Annotated[MessageStatus | None, Query(description="Filter to one message status")] = None,
) -> MessageStats:
    """Return message metrics derived from the authoritative stores.

    Metrics are unbounded and computed fresh on every call. An unknown
    ``conversation_id``/``project_id`` uses the shared 404 envelope; a malformed
    id or invalid ``role``/``status`` uses the shared 422 ``validation_error``
    envelope. The request-id header is set on every path.
    """
    return stats.stats(
        conversation_id=conversation_id,
        project_id=project_id,
        role=role,
        status=status,
    )


__all__ = ["router"]
