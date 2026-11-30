"""Authoritative workspace activity ISO-week/quarter directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_quarters_repository
from ..repositories.workspace_iso_week_quarters import (
    WorkspaceIsoWeekQuartersRepository,
)
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_quarters import WorkspaceIsoWeekQuarters

router = APIRouter(tags=["workspace", "iso-week-quarters"])


@router.get(
    "/workspace/iso-week-quarters", response_model=WorkspaceIsoWeekQuarters
)
def workspace_iso_week_quarters(
    repo: Annotated[
        WorkspaceIsoWeekQuartersRepository,
        Depends(get_workspace_iso_week_quarters_repository),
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
) -> WorkspaceIsoWeekQuarters:
    """Return a zero-filled per-domain ISO-week × quarter directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 212 cells are ordered w01 first (``w01``..``w53``), then q1 first
    (``q1``..``q4``); ``peak_iso_week_quarter``/
    ``busiest_iso_week_quarter`` break ties by the lowest cell (w01 first, then
    q1 first). Every canonical domain is emitted in order; the two whole-scope
    values describe the whole filtered scope. An optional ``domain`` narrows to
    one domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.iso_week_quarters(
        domain=domain, project_id=project_id, window=window
    )


__all__ = ["router"]
