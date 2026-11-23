"""Authoritative message-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_message_domain_overview_repository
from ..repositories.message_domain_overview import MessageDomainOverviewRepository
from ..schemas.conversation import MessageRole
from ..schemas.message_domain_overview import MessageDomainOverview

router = APIRouter(tags=["messages", "overview"])


@router.get("/messages/overview", response_model=MessageDomainOverview)
def message_domain_overview(
    overview: Annotated[
        MessageDomainOverviewRepository,
        Depends(get_message_domain_overview_repository),
    ],
    conversation_id: Annotated[
        UUID | None, Query(description="Scope to one conversation")
    ] = None,
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    role: Annotated[MessageRole | None, Query(description="Scope to one message role")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent messages to include"),
    ] = 5,
) -> MessageDomainOverview:
    """Return a message dashboard snapshot from the authoritative stores.

    Whole-scope counts, breakdowns, average and recency agree with
    ``/messages/stats``; ``recent_messages`` is a bounded newest-first page from
    ``/messages/feed``. Filters narrow both source views identically. An unknown
    conversation/project uses the shared 404 envelope; a malformed id, invalid
    role or out-of-range ``recent_limit`` uses the shared 422 envelope.
    """
    return overview.overview(
        conversation_id=conversation_id,
        project_id=project_id,
        role=role,
        recent_limit=recent_limit,
    )


__all__ = ["router"]
