"""Authoritative workspace activity month-profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_months_repository
from ..repositories.workspace_months import WorkspaceMonthsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_months import WorkspaceMonths

router = APIRouter(tags=["workspace", "months"])


@router.get("/workspace/months", response_model=WorkspaceMonths)
def workspace_months(
    repo: Annotated[
        WorkspaceMonthsRepository,
        Depends(get_workspace_months_repository),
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
) -> WorkspaceMonths:
    """Return a zero-filled per-domain activity month-profile directory.

    Each domain's January-first record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. Every canonical domain is emitted in order; the
    two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.months(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
