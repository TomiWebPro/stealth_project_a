"""Authoritative workspace domain-directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_domains_repository
from ..repositories.workspace_domains import WorkspaceDomainsRepository
from ..schemas.workspace_domains import WorkspaceDomain, WorkspaceDomains

router = APIRouter(tags=["workspace", "domains"])


@router.get("/workspace/domains", response_model=WorkspaceDomains)
def workspace_domains(
    repo: Annotated[
        WorkspaceDomainsRepository,
        Depends(get_workspace_domains_repository),
    ],
    domain: Annotated[
        WorkspaceDomain | None,
        Query(description="Narrow to one canonical domain"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped derivations to one project"),
    ] = None,
) -> WorkspaceDomains:
    """Return a zero-filled per-domain size and activity directory.

    ``records`` comes from each domain's own ``/{domain}/stats`` headline and
    ``active_days`` from its ``/{domain}/calendar`` total, so the directory cannot
    drift from the per-domain views. Every canonical domain is emitted in order;
    the totals describe the whole filtered scope. An optional ``domain`` narrows
    to one domain; an optional ``project_id`` validates the project (unknown →
    shared 404 ``project_not_found``) and scopes only the domains with a project
    axis. A malformed id/domain uses the shared 422 ``validation_error`` envelope.
    """
    return repo.domains(domain=domain, project_id=project_id)


__all__ = ["router"]
