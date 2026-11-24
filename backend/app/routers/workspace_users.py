"""Authoritative workspace user-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_users_repository
from ..repositories.workspace_users import WorkspaceUsersRepository
from ..schemas.workspace_users import WorkspaceUserBoard

router = APIRouter(tags=["workspace", "users"])


@router.get("/workspace/users", response_model=WorkspaceUserBoard)
def workspace_users(
    repo: Annotated[
        WorkspaceUsersRepository,
        Depends(get_workspace_users_repository),
    ],
    org_id: Annotated[
        UUID | None,
        Query(description="Narrow the role breakdown to one organization"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many accounts to include in the page"),
    ] = 20,
) -> WorkspaceUserBoard:
    """Return a bounded page of authoritative per-user snapshots.

    Each row reuses the canonical single-user overview derivation so the board
    cannot drift from ``/users/{user_id}/overview``. ``total`` counts every account
    and the zero-filled ``by_role`` breakdown describes the whole scoped membership
    set; only ``users`` is bounded by ``limit``. An optional ``org_id`` narrows only
    ``by_role`` (matching ``/users/stats?org_id=``); a malformed id or out-of-range
    ``limit`` uses the shared 422 envelope.
    """
    return repo.board(org_id=org_id, limit=limit)


__all__ = ["router"]
