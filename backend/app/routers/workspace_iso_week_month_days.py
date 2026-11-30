"""Authoritative workspace activity ISO-week/day-of-month directory endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_workspace_iso_week_month_days_repository
from ..repositories.workspace_iso_week_month_days import (
    WorkspaceIsoWeekMonthDaysRepository,
)
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_iso_week_month_days import WorkspaceIsoWeekMonthDays

router = APIRouter(tags=["workspace", "iso-week-month-days"])


@router.get(
    "/workspace/iso-week-month-days", response_model=WorkspaceIsoWeekMonthDays
)
def workspace_iso_week_month_days(
    repo: Annotated[
        WorkspaceIsoWeekMonthDaysRepository,
        Depends(get_workspace_iso_week_month_days_repository),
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
) -> WorkspaceIsoWeekMonthDays:
    """Return a zero-filled per-domain ISO-week × day-of-month directory.

    Each domain's cells come from the record timestamps in its own
    ``/{domain}/feed`` items, so the directory cannot drift from the per-domain
    views. The 1643 cells are ordered w01 first (``w01``..``w53``), then d01
    first (``d01``..``d31``); ``peak_iso_week_day``/``busiest_iso_week_day``
    break ties by the lowest cell (w01 first, then d01 first). Every canonical
    domain is emitted in order; the two whole-scope values describe the whole
    filtered scope. An optional ``domain`` narrows to one domain; an optional
    ``project_id`` validates the project (unknown → shared 404
    ``project_not_found``) and scopes only the domains with a project axis.
    ``window`` bounds the history considered (1..1095). A malformed
    id/domain/window uses the shared 422 ``validation_error`` envelope.
    """
    return repo.iso_week_month_days(
        domain=domain, project_id=project_id, window=window
    )


__all__ = ["router"]
