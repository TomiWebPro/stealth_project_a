"""Authoritative workspace activity ISO week-of-year profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_weeks_repository
from ..repositories.workspace_weeks import WorkspaceWeeksRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_weeks import WorkspaceWeeks

router = APIRouter(tags=["workspace", "weeks"])


@router.get("/workspace/weeks", response_model=WorkspaceWeeks)
def workspace_weeks(
    repo: Annotated[
        WorkspaceWeeksRepository,
        Depends(get_workspace_weeks_repository),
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
) -> WorkspaceWeeks:
    """Return a zero-filled per-domain ISO week-of-year profile directory.

    Each domain's ISO week record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. ``w01``..``w53`` are the stable string keys for
    ISO weeks 1..53 (``w53`` only fills in years with 53 ISO weeks). Every
    canonical domain is emitted in order; the two whole-scope values describe
    the whole filtered scope. An optional ``domain`` narrows to one domain; an
    optional ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.weeks(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
