"""Authoritative workspace activity-trend directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_trends_repository
from ..repositories.workspace_trends import WorkspaceTrendsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_trends import WorkspaceTrends

router = APIRouter(tags=["workspace", "trends"])


@router.get("/workspace/trends", response_model=WorkspaceTrends)
def workspace_trends(
    repo: Annotated[
        WorkspaceTrendsRepository,
        Depends(get_workspace_trends_repository),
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
        Query(ge=1, le=90, description="Days in each of the recent and prior windows"),
    ] = 30,
) -> WorkspaceTrends:
    """Return a zero-filled per-domain recent-vs-prior activity directory.

    ``recent_count``/``prior_count`` come from each domain's own ``/{domain}/calendar``
    active-day buckets, so the directory cannot drift from the per-domain views.
    Every canonical domain is emitted in order; the three whole-scope values
    describe the whole filtered scope. An optional ``domain`` narrows to one
    domain; an optional ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds both compared windows (1..90). A malformed id/domain/window
    uses the shared 422 ``validation_error`` envelope.
    """
    return repo.trends(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
