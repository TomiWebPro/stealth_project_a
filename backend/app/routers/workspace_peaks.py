"""Authoritative workspace peak-activity directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_peaks_repository
from ..repositories.workspace_peaks import WorkspacePeaksRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_peaks import WorkspacePeaks

router = APIRouter(tags=["workspace", "peaks"])


@router.get("/workspace/peaks", response_model=WorkspacePeaks)
def workspace_peaks(
    repo: Annotated[
        WorkspacePeaksRepository,
        Depends(get_workspace_peaks_repository),
    ],
    domain: Annotated[
        WorkspaceDomain | None,
        Query(description="Narrow to one canonical domain"),
    ] = None,
    project_id: Annotated[
        UUID | None,
        Query(description="Narrow project-scoped derivations to one project"),
    ] = None,
) -> WorkspacePeaks:
    """Return a zero-filled per-domain calendar-peak directory.

    ``peak_day``/``peak_count`` come from each domain's own ``/{domain}/calendar``
    active-day buckets, so the directory cannot drift from the per-domain views.
    Every canonical domain is emitted in order; ``total_peak_records`` and
    ``busiest_day`` describe the whole filtered scope. An optional ``domain``
    narrows to one domain; an optional ``project_id`` validates the project (unknown
    → shared 404 ``project_not_found``) and scopes only the domains with a project
    axis. A malformed id/domain uses the shared 422 ``validation_error`` envelope.
    """
    return repo.peaks(domain=domain, project_id=project_id)


__all__ = ["router"]
