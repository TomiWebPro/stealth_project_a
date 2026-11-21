"""Authoritative cross-domain search autocomplete repository.

Suggestions are derived fresh from the same authoritative stores ``/search``
reads, on every call: there is no second index to drift and removing the router
leaves no collection behind. The ranking reuses ``_score`` and ``_KIND_ORDER``
from :mod:`app.repositories.search` verbatim, so a suggestion's order and score
can never disagree with the full ``SearchResult`` it expands into.

Soft-deleted assets are excluded (matching ``/search`` and ``/search/stats``).
Ordering is deterministic ``(-score, kind order, insertion order)`` and is
byte-for-byte identical across the in-memory and SQLite stores. ``total`` counts
every match in scope before the ``limit`` page is applied.
"""

from __future__ import annotations

from ..schemas.asset import Asset
from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.conversation import Conversation
from ..schemas.search import SearchResultKind
from ..schemas.search_suggest import SearchSuggestItem, SearchSuggestResponse
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .search import _KIND_ORDER, _score


class SearchSuggestRepository(BaseRepository):
    def __init__(self, store: DocumentStore, clock=utcnow) -> None:
        super().__init__(store, clock)

    def suggest(
        self,
        query: str,
        *,
        kind: SearchResultKind | None = None,
        limit: int = 10,
    ) -> SearchSuggestResponse:
        """Return up to ``limit`` ranked suggestions, best first.

        A blank query returns an empty page with a zero total rather than an
        error; the router enforces a non-empty ``q`` on the wire, but this keeps
        the repository safe for direct callers too (mirroring ``SearchRepository``).
        """
        needle = query.strip().lower()
        if not needle:
            return SearchSuggestResponse(query=query, suggestions=[], total=0)

        # (negative score, kind order, insertion order, suggestion)
        ranked: list[tuple[float, int, int, SearchSuggestItem]] = []
        sequence = 0

        if kind is None or kind == "project":
            for project in self._load_all(Collections.PROJECTS, Project):
                score = _score(project.name, needle)
                if score:
                    ranked.append(
                        (
                            -score,
                            _KIND_ORDER["project"],
                            sequence,
                            SearchSuggestItem(
                                kind="project",
                                id=project.id,
                                label=project.name,
                                sublabel=project.description,
                                score=score,
                            ),
                        )
                    )
                sequence += 1

        if kind is None or kind == "asset":
            for asset in self._load_all(Collections.ASSETS, Asset):
                if asset.status == "deleted":
                    continue
                name_score = _score(asset.name, needle)
                tag_score = _score(" ".join(asset.tags), needle) * 0.75
                score = round(max(name_score, tag_score), 4)
                if score:
                    ranked.append(
                        (
                            -score,
                            _KIND_ORDER["asset"],
                            sequence,
                            SearchSuggestItem(
                                kind="asset",
                                id=asset.id,
                                label=asset.name,
                                sublabel=asset.type,
                                score=score,
                            ),
                        )
                    )
                sequence += 1

        if kind is None or kind == "conversation":
            projects = {
                project.id: project
                for project in self._load_all(Collections.PROJECTS, Project)
            }
            for conversation in self._load_all(Collections.CONVERSATIONS, Conversation):
                score = _score(conversation.title, needle)
                if score:
                    owner = projects.get(conversation.project_id)
                    ranked.append(
                        (
                            -score,
                            _KIND_ORDER["conversation"],
                            sequence,
                            SearchSuggestItem(
                                kind="conversation",
                                id=conversation.id,
                                label=conversation.title,
                                sublabel=owner.name if owner else None,
                                score=score,
                            ),
                        )
                    )
                sequence += 1

        ranked.sort(key=lambda row: (row[0], row[1], row[2]))
        return SearchSuggestResponse(
            query=query,
            suggestions=[row[3] for row in ranked[:limit]],
            total=len(ranked),
        )


__all__ = ["SearchSuggestRepository"]
