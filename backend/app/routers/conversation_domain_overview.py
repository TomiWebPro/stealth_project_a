"""Authoritative conversation-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_conversation_domain_overview_repository
from ..repositories.conversation_domain_overview import ConversationDomainOverviewRepository
from ..schemas.conversation_domain_overview import ConversationDomainOverview

router = APIRouter(tags=["conversations", "overview"])


@router.get("/conversations/overview", response_model=ConversationDomainOverview)
def conversation_domain_overview(
    overview: Annotated[
        ConversationDomainOverviewRepository,
        Depends(get_conversation_domain_overview_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope to one project")] = None,
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent conversations to include"),
    ] = 5,
) -> ConversationDomainOverview:
    """Return a conversation dashboard snapshot from the authoritative stores.

    Whole-scope counts, the zero-filled message role/status breakdowns and recency
    agree with ``/conversations/stats``; ``recent_conversations`` is a bounded
    newest-first page from ``/conversations/feed``. An unknown project uses the shared
    404 envelope; a malformed id or out-of-range ``recent_limit`` uses the shared 422
    envelope.
    """
    return overview.overview(project_id=project_id, recent_limit=recent_limit)


__all__ = ["router"]
