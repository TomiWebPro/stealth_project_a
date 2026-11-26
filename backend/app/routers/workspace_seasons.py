"""Authoritative workspace activity season profile directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_seasons_repository
from ..repositories.workspace_seasons import WorkspaceSeasonsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_seasons import WorkspaceSeasons

router = APIRouter(tags=["workspace", "seasons"])


@router.get("/workspace/seasons", response_model=WorkspaceSeasons)
def workspace_seasons(
    repo: Annotated[
        WorkspaceSeasonsRepository,
        Depends(get_workspace_seasons_repository),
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
) -> WorkspaceSeasons:
    """Return a zero-filled per-domain season profile directory.

    Each domain's season record-count distribution comes from its own
    ``/{domain}/calendar`` active-day buckets, so the directory cannot drift
    from the per-domain views. Meteorological seasons are ``spring`` (Mar-May),
    ``summer`` (Jun-Aug), ``autumn`` (Sep-Nov) and ``winter`` (Dec-Feb) — stable
    string keys deliberately distinct from calendar quarters. Every canonical
    domain is emitted in order; the two whole-scope values describe the whole
    filtered scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.seasons(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
