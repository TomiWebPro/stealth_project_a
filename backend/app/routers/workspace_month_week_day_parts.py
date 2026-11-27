"""Authoritative workspace activity week-of-month/day-part directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_week_day_parts_repository
from ..repositories.workspace_month_week_day_parts import WorkspaceMonthWeekDayPartsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_week_day_parts import WorkspaceMonthWeekDayParts

router = APIRouter(tags=["workspace", "month-week-day-parts"])


@router.get("/workspace/month-week-day-parts", response_model=WorkspaceMonthWeekDayParts)
def workspace_month_week_day_parts(
    repo: Annotated[
        WorkspaceMonthWeekDayPartsRepository,
        Depends(get_workspace_month_week_day_parts_repository),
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
) -> WorkspaceMonthWeekDayParts:
    """Return a zero-filled per-domain week-of-month × day-part heatmap.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 20 cells are ordered wk1..wk5 (days 1-7, 8-14, 15-21, 22-28 and
    29-31), each with night, morning, afternoon, evening;
    ``peak_week_day_part``/``busiest_week_day_part`` break ties by the lowest
    cell (wk1 first, night first). Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.month_week_day_parts(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
