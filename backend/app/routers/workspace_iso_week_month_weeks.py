"""Authoritative workspace activity ISO-week/week-of-month directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_month_weeks_repository
from ..repositories.workspace_iso_week_month_weeks import (
    WorkspaceIsoWeekMonthWeeksRepository,
)
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_month_weeks import WorkspaceIsoWeekMonthWeeks

router = APIRouter(tags=["workspace", "iso-week-month-weeks"])


@router.get(
    "/workspace/iso-week-month-weeks", response_model=WorkspaceIsoWeekMonthWeeks
)
def workspace_iso_week_month_weeks(
    repo: Annotated[
        WorkspaceIsoWeekMonthWeeksRepository,
        Depends(get_workspace_iso_week_month_weeks_repository),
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
) -> WorkspaceIsoWeekMonthWeeks:
    """Return a zero-filled per-domain ISO-week × week-of-month directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 265 cells are ordered w01 first (``w01``..``w53``), then wk1 first
    (``wk1``..``wk5``); ``peak_iso_week_month_week``/
    ``busiest_iso_week_month_week`` break ties by the lowest cell (w01 first, then
    wk1 first). Every canonical domain is emitted in order; the two whole-scope
    values describe the whole filtered scope. An optional ``domain`` narrows to
    one domain; an optional ``project_id`` validates the project (unknown → shared
    404 ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.iso_week_month_weeks(
        domain=domain, project_id=project_id, window=window
    )


__all__ = ["router"]
