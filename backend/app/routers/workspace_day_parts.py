"""Authoritative workspace activity day-part profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_day_parts_repository
from ..repositories.workspace_day_parts import WorkspaceDayPartsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_day_parts import WorkspaceDayParts

router = APIRouter(tags=["workspace", "day-parts"])


@router.get("/workspace/day-parts", response_model=WorkspaceDayParts)
def workspace_day_parts(
    repo: Annotated[
        WorkspaceDayPartsRepository,
        Depends(get_workspace_day_parts_repository),
    ],
    domain: Annotated[
        WorkspaceDomain | None,
        Query(description="Narrow to one canonical domain"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped derivations to one project"),
    ] = None,
    window: Annotated[
        int,
        Query(ge=1, le=1095, description="Days of activity history to consider"),
    ] = 365,
) -> WorkspaceDayParts:
    """Return a zero-filled per-domain UTC day-part profile directory.

    Each domain's part buckets come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. Parts are 6-hour UTC bands in canonical order (night/morning/
    afternoon/evening); ``peak_part``/``busiest_part`` break ties by that order.
    Every canonical domain is emitted in order; the two whole-scope values
    describe the whole filtered scope. An optional ``domain`` narrows to one
    domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.parts(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
