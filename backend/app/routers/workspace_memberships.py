"""Authoritative workspace membership-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_memberships_repository
from ..repositories.workspace_memberships import WorkspaceMembershipsRepository
from ..schemas.auth import MemberRole
from ..schemas.workspace_memberships import WorkspaceMembershipBoard

router = APIRouter(tags=["workspace", "memberships"])


@router.get("/workspace/memberships", response_model=WorkspaceMembershipBoard)
def workspace_memberships(
    repo: Annotated[
        WorkspaceMembershipsRepository,
        Depends(get_workspace_memberships_repository),
    ],
    org_id: Annotated[
        UUID | None,
        Query(description="Narrow the board to one organization"),
    ] = None,
    role: Annotated[
        MemberRole | None,
        Query(description="Narrow the board to one membership role"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many memberships to include in the page"),
    ] = 20,
) -> WorkspaceMembershipBoard:
    """Return a bounded page of authoritative per-membership snapshots.

    Each row carries the joined org/user identity and the whole-scope activity
    counts reused from ``/orgs/{org_id}/members/{user_id}/overview`` so the board
    cannot drift from that view. Rows follow the canonical ``/memberships/feed``
    newest-first ``(joined_at, org_id, user_id)`` order; ``total`` counts every
    membership in scope before the bounded ``limit`` page and the zero-filled
    ``by_role``/``by_organization`` breakdowns agree with ``/memberships/stats``.
    Optional ``org_id``/``role`` filters narrow rows, total and breakdowns
    together. An unknown-but-valid org yields a zero-filled 200 (matching the
    feed); a malformed id, invalid role or out-of-range ``limit`` uses the shared
    422 envelope.
    """
    return repo.board(org_id=org_id, role=role, limit=limit)


__all__ = ["router"]
