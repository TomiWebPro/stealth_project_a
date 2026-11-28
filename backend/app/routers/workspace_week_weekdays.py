"""Authoritative workspace activity ISO-week/weekday directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_week_weekdays_repository
from ..repositories.workspace_week_weekdays import WorkspaceWeekWeekdaysRepository
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_week_weekdays import WorkspaceWeekWeekdays

router = APIRouter(tags=["workspace", "week-weekdays"])


@router.get("/workspace/week-weekdays", response_model=WorkspaceWeekWeekdays)
def workspace_week_weekdays(
    repo: Annotated[
        WorkspaceWeekWeekdaysRepository,
        Depends(get_workspace_week_weekdays_repository),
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
) -> WorkspaceWeekWeekdays:
    """Return a zero-filled per-domain ISO-week × weekday directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 371 cells are ordered ``w01`` first then Monday-first;
    ``peak_week_weekday``/``busiest_week_weekday`` break ties by the lowest cell
    (ISO week first, Monday first). Every canonical domain is emitted in order;
    the two whole-scope values describe the whole filtered scope. An optional
    ``domain`` narrows to one domain; an optional ``project_id`` validates the
    project (unknown → shared 404 ``project_not_found``) and scopes only the
    domains with a project axis. ``window`` bounds the history considered
    (1..1095). A malformed id/domain/window uses the shared 422 ``validation_error``
    envelope.
    """
    return repo.week_weekdays(domain=domain, project_id=project_id, window=window)


__all__ = ["router"]
