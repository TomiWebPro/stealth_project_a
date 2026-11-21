"""Authoritative unified workspace timeline endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_timeline_repository
from ..repositories.timeline import TimelineRepository
from ..schemas.timeline import Timeline, TimelineKind

router = APIRouter(tags=["timeline", "activity"])


@router.get("/timeline", response_model=Timeline)
def timeline(
    repo: Annotated[TimelineRepository, Depends(get_timeline_repository)],
    kind: Annotated[
        TimelineKind | None,
        Query(description="Restrict the stream to one canonical domain kind"),
    ] = None,
    project_id: Annotated[
        UUID | None, Query(description="Restrict the stream to one project")
    ] = None,
    limit: Annotated[
        int, Query(ge=1, le=100, description="Maximum number of entries to return")
    ] = 50,
) -> Timeline:
    """Return a newest-first, typed workspace timeline from authoritative stores.

    The stream merges projects/assets/jobs/conversations/messages/comments/
    uploads into one bounded page with a zero-filled per-kind breakdown and a
    whole-scope ``total``. An unknown ``project_id`` uses the shared 404
    ``project_not_found`` envelope; an invalid ``kind``/``limit``/id uses the
    shared 422 validation envelope.
    """
    return repo.timeline(kind=kind, project_id=project_id, limit=limit)


__all__ = ["router"]
