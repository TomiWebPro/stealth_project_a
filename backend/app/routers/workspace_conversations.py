"""Authoritative workspace conversation-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_conversations_repository
from ..repositories.workspace_conversations import WorkspaceConversationsRepository
from ..schemas.conversation import MessageRole
from ..schemas.workspace_conversations import WorkspaceConversationBoard

router = APIRouter(tags=["workspace", "conversations"])


@router.get("/workspace/conversations", response_model=WorkspaceConversationBoard)
def workspace_conversations(
    repo: Annotated[
        WorkspaceConversationsRepository,
        Depends(get_workspace_conversations_repository),
    ],
    role: Annotated[
        MessageRole | None,
        Query(description="Filter to conversations whose latest message has this role"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many conversations to include in the page"),
    ] = 20,
) -> WorkspaceConversationBoard:
    """Return a bounded page of authoritative per-conversation snapshots.

    Each row reuses the canonical single-conversation overview derivation so the
    board cannot drift from ``/conversations/{id}/overview``. ``total`` and the
    zero-filled role breakdown describe the whole filtered scope; only
    ``conversations`` is bounded by ``limit``. An unknown ``project_id`` uses the
    shared 404 envelope; an invalid role or out-of-range ``limit`` uses the shared
    422 envelope.
    """
    return repo.board(role=role, project_id=project_id, limit=limit)


__all__ = ["router"]
