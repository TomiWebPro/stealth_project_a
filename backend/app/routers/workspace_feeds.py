"""Authoritative workspace feed-directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_feeds_repository
from ..repositories.workspace_feeds import WorkspaceFeedsRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_feeds import WorkspaceFeeds

router = APIRouter(tags=["workspace", "feeds"])


@router.get("/workspace/feeds", response_model=WorkspaceFeeds)
def workspace_feeds(
    repo: Annotated[
        WorkspaceFeedsRepository,
        Depends(get_workspace_feeds_repository),
    ],
    domain: Annotated[
        WorkspaceDomain | None,
        Query(description="Narrow to one canonical domain"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped derivations to one project"),
    ] = None,
) -> WorkspaceFeeds:
    """Return a zero-filled per-domain feed-size and recency directory.

    ``total`` comes from each domain's own ``/{domain}/feed`` whole-scope count and
    ``newest_day`` from its ``/{domain}/calendar`` newest active day, so the
    directory cannot drift from either view. Every canonical domain is emitted in
    order; ``total_items`` and ``latest_day`` describe the whole filtered scope. An
    optional ``domain`` narrows to one domain; an optional ``project_id`` validates
    the project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. A malformed id/domain uses the shared 422
    ``validation_error`` envelope.
    """
    return repo.feeds(domain=domain, project_id=project_id)


__all__ = ["router"]
