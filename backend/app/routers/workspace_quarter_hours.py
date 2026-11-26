"""Authoritative workspace activity quarter-hour heatmap directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_quarter_hours_repository
from ..repositories.workspace_quarter_hours import WorkspaceQuarterHoursRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_quarter_hours import WorkspaceQuarterHours

router = APIRouter(tags=["workspace", "quarter-hours"])


@router.get("/workspace/quarter-hours", response_model=WorkspaceQuarterHours)
def workspace_quarter_hours(
    repo: Annotated[
        WorkspaceQuarterHoursRepository,
        Depends(get_workspace_quarter_hours_repository),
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
) -> WorkspaceQuarterHours:
    """Return a zero-filled per-domain Q1-first × UTC-hour heatmap directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 96 cells are ordered Q1-first then hour 0..23;
    ``peak_quarter_hour``/``busiest_quarter_hour`` break ties by the lowest cell.
    Every canonical domain is emitted in order; the two whole-scope values
    describe the whole filtered scope. An optional ``domain`` narrows to one
    domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed id/domain/
    window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.quarter_hours(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
