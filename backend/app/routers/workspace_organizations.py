"""Authoritative workspace organization-board endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_organizations_repository
from ..repositories.workspace_organizations import WorkspaceOrganizationsRepository
from ..schemas.workspace_organizations import WorkspaceOrganizationBoard

router = APIRouter(tags=["workspace", "organizations"])


@router.get("/workspace/organizations", response_model=WorkspaceOrganizationBoard)
def workspace_organizations(
    repo: Annotated[
        WorkspaceOrganizationsRepository,
        Depends(get_workspace_organizations_repository),
    ],
    org_id: Annotated[
        UUID | None,
        Query(description="Narrow the role breakdown to one organization"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many organizations to include in the page"),
    ] = 20,
) -> WorkspaceOrganizationBoard:
    """Return a bounded page of authoritative per-organization snapshots.

    Each row reuses the canonical single-organization overview derivation so the
    board cannot drift from ``/orgs/{org_id}/overview``; rows and ``total`` stay
    unfiltered and agree with ``/orgs/feed``. The optional ``org_id`` narrows only
    the zero-filled ``by_role`` breakdown (matching ``/orgs/stats``). Only
    ``organizations`` is bounded by ``limit``. A malformed ``org_id`` or
    out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(org_id=org_id, limit=limit)


__all__ = ["router"]
