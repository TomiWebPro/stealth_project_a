"""Authoritative workspace provider-board endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_providers_repository
from ..repositories.workspace_providers import WorkspaceProvidersRepository
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.workspace_providers import WorkspaceProviderBoard

router = APIRouter(tags=["workspace", "providers"])


@router.get("/workspace/providers", response_model=WorkspaceProviderBoard)
def workspace_providers(
    repo: Annotated[
        WorkspaceProvidersRepository,
        Depends(get_workspace_providers_repository),
    ],
    location: Annotated[
        ProviderLocation | None,
        Query(description="Filter to one runtime location"),
    ] = None,
    status: Annotated[
        ProviderStatus | None,
        Query(description="Filter to one health status"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many providers to include in the page"),
    ] = 20,
) -> WorkspaceProviderBoard:
    """Return a bounded page of authoritative per-provider snapshots.

    Each row reuses the canonical single-provider overview derivation so the board
    cannot drift from ``/providers/{provider_id}/overview``. ``total`` and the
    zero-filled status/location breakdowns describe the whole filtered scope; only
    ``providers`` is bounded by ``limit``. An invalid location/status or
    out-of-range ``limit`` uses the shared 422 envelope.
    """
    return repo.board(location=location, status=status, limit=limit)


__all__ = ["router"]
