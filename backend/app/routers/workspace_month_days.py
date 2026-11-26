"""Authoritative workspace activity day-of-month profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_month_days_repository
from ..repositories.workspace_month_days import WorkspaceMonthDaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_month_days import WorkspaceMonthDays

router = APIRouter(tags=["workspace", "month-days"])


@router.get("/workspace/month-days", response_model=WorkspaceMonthDays)
def workspace_month_days(
    repo: Annotated[
        WorkspaceMonthDaysRepository,
        Depends(get_workspace_month_days_repository),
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
) -> WorkspaceMonthDays:
    """Return a zero-filled per-domain activity day-of-month profile directory.

    Each domain's day-of-month record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. ``d01``..``d31`` are the stable string keys for
    days 1..31 of the month. Every canonical domain is emitted in order; the two
    whole-scope values describe the whole filtered scope. An optional ``domain``
    narrows to one domain; an optional ``project_id`` validates the project
    (unknown → shared 404 ``project_not_found``) and scopes only the domains with
    a project axis. ``window`` bounds the history considered (1..1095). A
    malformed id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.days(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
