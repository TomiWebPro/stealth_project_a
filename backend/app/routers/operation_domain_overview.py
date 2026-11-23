"""Authoritative operation-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_operation_domain_overview_repository
from ..repositories.operation_domain_overview import OperationDomainOverviewRepository
from ..schemas.operation_domain_overview import OperationDomainOverview

router = APIRouter(tags=["operations", "overview"])


@router.get("/operations/overview", response_model=OperationDomainOverview)
def operation_domain_overview(
    overview: Annotated[
        OperationDomainOverviewRepository,
        Depends(get_operation_domain_overview_repository),
    ],
    streaming: Annotated[
        bool | None,
        Query(description="Filter to streaming or non-streaming operations"),
    ] = None,
    provider_id: Annotated[
        str | None,
        Query(description="Filter to operations bound to one provider"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many operations to include in the page"),
    ] = 5,
) -> OperationDomainOverview:
    """Return an operation-catalog dashboard snapshot from the authoritative catalog.

    Whole-scope counts and breakdowns agree with ``/operations/stats``;
    ``operations`` is a bounded deterministic page from ``/operations/feed``. Both
    ``streaming`` and ``provider_id`` narrow the whole snapshot; invalid filters
    or an out-of-range ``limit`` use the shared 422 validation envelope.
    """
    return overview.overview(streaming=streaming, provider_id=provider_id, limit=limit)


__all__ = ["router"]
