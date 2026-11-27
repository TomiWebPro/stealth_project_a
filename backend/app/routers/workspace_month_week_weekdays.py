"""Authoritative workspace activity week-of-month/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_week_weekdays_repository
from ..repositories.workspace_month_week_weekdays import (
    WorkspaceMonthWeekWeekdaysRepository,
)
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_week_weekdays import WorkspaceMonthWeekWeekdays

router = APIRouter(tags=["workspace", "month-week-weekdays"])


@router.get("/workspace/month-week-weekdays", response_model=WorkspaceMonthWeekWeekdays)
def workspace_month_week_weekdays(
    repo: Annotated[
        WorkspaceMonthWeekWeekdaysRepository,
        Depends(get_workspace_month_week_weekdays_repository),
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
) -> WorkspaceMonthWeekWeekdays:
    """Return a zero-filled per-domain wk1-first week-of-month × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 35 cells are ordered by week of month (``wk1``..``wk5``) each with
    the canonical Monday-first weekdays; ``peak_week_weekday``/
    ``busiest_week_weekday`` break ties by the lowest cell (wk1 first, Monday
    first). Every canonical domain is emitted in order; the two whole-scope
    values describe the whole filtered scope. An optional ``domain`` narrows to
    one domain; an optional ``project_id`` validates the project (unknown →
    shared 404 ``project_not_found``) and scopes only the domains with a project
    axis. ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.week_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
