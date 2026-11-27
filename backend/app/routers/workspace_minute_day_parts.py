"""Authoritative workspace activity minute/day-part directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_minute_day_parts_repository
from ..repositories.workspace_minute_day_parts import WorkspaceMinuteDayPartsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_minute_day_parts import WorkspaceMinuteDayParts

router = APIRouter(tags=["workspace", "minute-day-parts"])


@router.get("/workspace/minute-day-parts", response_model=WorkspaceMinuteDayParts)
def workspace_minute_day_parts(
    repo: Annotated[
        WorkspaceMinuteDayPartsRepository,
        Depends(get_workspace_minute_day_parts_repository),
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
) -> WorkspaceMinuteDayParts:
    """Return a zero-filled per-domain minute × UTC day-part record-count directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 240 cells are ordered minute 0..59, each with the canonical
    night/morning/afternoon/evening parts (UTC hour // 6);
    ``peak_minute_day_part``/``busiest_minute_day_part`` break ties by the lowest
    cell (minute first, night-first). Every canonical domain is emitted in
    order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and
    scopes only the domains with a project axis. ``window`` bounds the history
    considered (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.minute_day_parts(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
