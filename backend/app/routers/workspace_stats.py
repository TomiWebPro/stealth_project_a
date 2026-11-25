"""Authoritative workspace statistics rollup endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_stats_repository
from ..repositories.workspace_stats import WorkspaceStatsRepository
from ..schemas.workspace_stats import WorkspaceStats, WorkspaceStatsDomain

router = APIRouter(tags=["workspace", "stats"])


@router.get("/workspace/stats", response_model=WorkspaceStats)
def workspace_stats(
    repo: Annotated[
        WorkspaceStatsRepository,
        Depends(get_workspace_stats_repository),
    ],
    domain: Annotated[
        WorkspaceStatsDomain | None,
        Query(description="Narrow to one canonical domain headline"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped derivations to one project"),
    ] = None,
) -> WorkspaceStats:
    """Return a zero-filled per-domain headline count rollup.

    Every count is read from its domain's own ``/{domain}/stats`` derivation, so
    the rollup cannot drift from the per-domain views. ``by_domain`` is
    zero-filled over the canonical domain order and ``total`` is the sum of the
    headline counts over the whole filtered scope. An optional ``domain`` filter
    narrows to one domain; an optional ``project_id`` validates the project
    (unknown → shared 404 ``project_not_found``) and scopes only the domains with
    a project axis. A malformed id/domain uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.stats(domain=domain, project_id=project_id)


__all__ = ["router"]
