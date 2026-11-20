"""Authoritative single searchable-document overview endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_search_overview_repository
from ..repositories.search_overview import SearchOverviewRepository
from ..schemas.search import SearchResultKind
from ..schemas.search_overview import SearchOverview

router = APIRouter(tags=["search", "overview"])


@router.get(
    "/search/{kind}/{id}/overview",
    response_model=SearchOverview,
)
def search_overview(
    kind: SearchResultKind,
    id: UUID,
    overview: Annotated[SearchOverviewRepository, Depends(get_search_overview_repository)],
    recent_limit: Annotated[
        int,
        Query(ge=1, le=50, description="How many recent sibling documents to include"),
    ] = 5,
) -> SearchOverview:
    """Return a compact snapshot of one searchable document.

    ``kind`` is one canonical search result kind (project/asset/conversation) and
    ``id`` is the entity id; soft-deleted assets are excluded. An unknown document
    uses the shared 404 ``search_document_not_found`` envelope. A malformed path,
    unknown ``kind`` or out-of-range ``recent_limit`` uses the shared 422
    ``validation_error`` envelope.
    """
    return overview.overview(kind, id, recent_limit=recent_limit)


__all__ = ["router"]
