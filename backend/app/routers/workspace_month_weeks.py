"""Authoritative workspace activity week-of-month profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_weeks_repository
from ..repositories.workspace_month_weeks import WorkspaceMonthWeeksRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_weeks import WorkspaceMonthWeeks

router = APIRouter(tags=["workspace", "month-weeks"])


@router.get("/workspace/month-weeks", response_model=WorkspaceMonthWeeks)
def workspace_month_weeks(
    repo: Annotated[
        WorkspaceMonthWeeksRepository,
        Depends(get_workspace_month_weeks_repository),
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
) -> WorkspaceMonthWeeks:
    """Return a zero-filled per-domain week-of-month profile directory.

    Each domain's week-of-month record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. ``wk1``..``wk5`` are the stable string keys for
    days 1-7, 8-14, 15-21, 22-28 and 29-31. Every canonical domain is emitted in
    order; the two whole-scope values describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id``
    validates the project (unknown → shared 404 ``project_not_found``) and scopes
    only the domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.weeks(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
