"""Authoritative workspace message-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_messages_repository
from ..repositories.workspace_messages import WorkspaceMessagesRepository
from ..schemas.conversation import MessageRole
from ..schemas.workspace_messages import WorkspaceMessageBoard

router = APIRouter(tags=["workspace", "conversations"])


@router.get("/workspace/messages", response_model=WorkspaceMessageBoard)
def workspace_messages(
    repo: Annotated[
        WorkspaceMessagesRepository,
        Depends(get_workspace_messages_repository),
    ],
    role: Annotated[
        MessageRole | None,
        Query(description="Filter to messages written in one canonical role"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Scope the board to one project")
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many messages to include in the page"),
    ] = 20,
) -> WorkspaceMessageBoard:
    """Return a bounded page of authoritative per-message snapshots.

    Each row reuses the canonical single-message overview derivation so the board
    cannot drift from
    ``/conversations/{conversation_id}/messages/{message_id}/overview``. ``total``
    and the zero-filled role breakdown describe the whole filtered scope; only
    ``messages`` is bounded by ``limit``. An unknown ``project_id`` uses the shared
    404 envelope; an invalid role or out-of-range ``limit`` uses the shared 422
    envelope.
    """
    return repo.board(role=role, project_id=project_id, limit=limit)


__all__ = ["router"]
