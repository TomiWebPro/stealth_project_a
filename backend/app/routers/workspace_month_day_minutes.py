"""Authoritative workspace activity day-of-month/minute directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_day_minutes_repository
from ..repositories.workspace_month_day_minutes import WorkspaceMonthDayMinutesRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_day_minutes import WorkspaceMonthDayMinutes

router = APIRouter(tags=["workspace", "month-day-minutes"])


@router.get("/workspace/month-day-minutes", response_model=WorkspaceMonthDayMinutes)
def workspace_month_day_minutes(
    repo: Annotated[
        WorkspaceMonthDayMinutesRepository,
        Depends(get_workspace_month_day_minutes_repository),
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
) -> WorkspaceMonthDayMinutes:
    """Return a zero-filled per-domain day-of-month × UTC-minute directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 1860 cells are ordered d01 first (``d01``..``d31``), each minute
    ascending 0..59; ``peak_day_minute``/``busiest_day_minute`` break ties by the
    lowest cell (d01 first, then lowest minute). Every canonical domain is
    emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.day_minutes(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
