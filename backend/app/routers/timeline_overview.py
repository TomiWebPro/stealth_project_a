"""Authoritative single timeline-entry overview endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_timeline_overview_repository
from ..repositories.timeline_overview import TimelineOverviewRepository
from ..schemas.timeline_overview import TimelineOverview

router = APIRouter(tags=["timeline", "overview"])


@router.get(
    "/timeline/{entry_key}/overview",
    response_model=TimelineOverview,
)
def timeline_overview(
    entry_key: str,
    overview: Annotated[TimelineOverviewRepository, Depends(get_timeline_overview_repository)],
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent sibling entries to include"),
    ] = 5,
) -> TimelineOverview:
    """Return a compact snapshot of one workspace timeline entry.

    ``entry_key`` is the stable ``<kind>:<uuid>`` composite id printed in the
    timeline feed. A malformed key uses the shared 422 ``validation_error``
    envelope; a well-formed key with no matching live entry uses the shared 404
    ``timeline_entry_not_found`` envelope. An out-of-range ``recent_limit`` uses
    the shared 422 envelope.
    """
    return overview.overview(entry_key, recent_limit=recent_limit)


__all__ = ["router"]
