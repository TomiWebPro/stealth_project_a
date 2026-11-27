"""Authoritative workspace activity month/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_weekdays_repository
from ..repositories.workspace_month_weekdays import WorkspaceMonthWeekdaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_weekdays import WorkspaceMonthWeekdays

router = APIRouter(tags=["workspace", "month-weekdays"])


@router.get("/workspace/month-weekdays", response_model=WorkspaceMonthWeekdays)
def workspace_month_weekdays(
    repo: Annotated[
        WorkspaceMonthWeekdaysRepository,
        Depends(get_workspace_month_weekdays_repository),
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
) -> WorkspaceMonthWeekdays:
    """Return a zero-filled per-domain month × weekday record-count directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 84 cells are ordered January-first, each with the canonical
    Monday-first weekdays; ``peak_month_weekday``/``busiest_month_weekday`` break
    ties by the lowest cell (month first, Monday first). Every canonical domain
    is emitted in order; the two whole-scope values describe the whole filtered
    scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.month_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
