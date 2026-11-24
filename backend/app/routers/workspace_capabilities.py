"""Authoritative workspace capability-board endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_capabilities_repository
from ..repositories.workspace_capabilities import WorkspaceCapabilitiesRepository
from ..schemas.provider import ProviderLocation, ProviderStatus
from ..schemas.workspace_capabilities import WorkspaceCapabilityBoard

router = APIRouter(tags=["workspace", "capabilities"])


@router.get("/workspace/capabilities", response_model=WorkspaceCapabilityBoard)
def workspace_capabilities(
    repo: Annotated[
        WorkspaceCapabilitiesRepository,
        Depends(get_workspace_capabilities_repository),
    ],
    location: Annotated[
        ProviderLocation | None,
        Query(description="Narrow the location breakdown to one runtime location"),
    ] = None,
    status: Annotated[
        ProviderStatus | None,
        Query(description="Narrow the status breakdown to one health status"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=100, description="How many capabilities to include in the page"),
    ] = 20,
) -> WorkspaceCapabilityBoard:
    """Return a bounded page of authoritative per-capability snapshots.

    Each row reuses the canonical single-capability overview derivation so the
    board cannot drift from ``/capabilities/{operation_id}/overview``; rows and
    ``total`` stay unfiltered and agree with ``/capabilities/feed``. The optional
    ``location``/``status`` narrow only the zero-filled status/location breakdowns
    (matching ``/capabilities/stats`` wire shapes). Only ``capabilities`` is bounded
    by ``limit``. An invalid filter or out-of-range ``limit`` uses the shared 422
    envelope.
    """
    return repo.board(location=location, status=status, limit=limit)


__all__ = ["router"]
