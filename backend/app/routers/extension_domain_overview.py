"""Authoritative extension-domain overview endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_extension_domain_overview_repository
from ..repositories.extension_domain_overview import ExtensionDomainOverviewRepository
from ..schemas.extension_domain_overview import ExtensionDomainOverview
from ..schemas.provider import ExtensionStatus, ExtensionType

router = APIRouter(tags=["extensions", "overview"])


@router.get("/extensions/overview", response_model=ExtensionDomainOverview)
def extension_domain_overview(
    overview: Annotated[
        ExtensionDomainOverviewRepository,
        Depends(get_extension_domain_overview_repository),
    ],
    extension_type: Annotated[
        ExtensionType | None,
        Query(alias="type", description="Scope the snapshot to one extension type"),
    ] = None,
    status: Annotated[
        ExtensionStatus | None,
        Query(description="Scope the snapshot to one lifecycle status"),
    ] = None,
    limit: Annotated[
        int,
        Query(ge=1, le=200, description="How many installed extensions to include in the page"),
    ] = 50,
) -> ExtensionDomainOverview:
    """Return an extension-fleet dashboard snapshot from the authoritative stores.

    Whole-scope counts and breakdowns agree with ``/extensions/stats``;
    ``extensions`` is a bounded deterministic page from ``/extensions/feed``. Both
    ``type`` and ``status`` narrow the whole snapshot; invalid filters or an
    out-of-range ``limit`` use the shared 422 validation envelope.
    """
    return overview.overview(type=extension_type, status=status, limit=limit)


__all__ = ["router"]
