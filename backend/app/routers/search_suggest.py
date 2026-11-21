"""Authoritative cross-domain search autocomplete endpoint."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_search_suggest_repository
from ..repositories.search_suggest import SearchSuggestRepository
from ..schemas.search import SearchResultKind
from ..schemas.search_suggest import SearchSuggestResponse

router = APIRouter(tags=["search", "autocomplete"])


@router.get("/search/suggest", response_model=SearchSuggestResponse)
def search_suggest(
    q: Annotated[
        str,
        Query(min_length=1, max_length=200, description="Case-insensitive prefix text"),
    ],
    suggest: Annotated[SearchSuggestRepository, Depends(get_search_suggest_repository)],
    kind: Annotated[
        SearchResultKind | None,
        Query(description="Restrict suggestions to one entity kind"),
    ] = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> SearchSuggestResponse:
    """Return compact autocomplete suggestions, best first.

    Ranking is identical to ``GET /search`` (soft-deleted assets excluded), so a
    suggestion always expands into the same full result. ``total`` counts every
    match in scope before the bounded ``suggestions`` page. Invalid filters
    (blank/over-long ``q``, unknown ``kind``, out-of-range ``limit``) use the
    shared 422 validation envelope; a valid query with no matches returns an
    empty page, not an error.
    """
    return suggest.suggest(q, kind=kind, limit=limit)


__all__ = ["router"]
