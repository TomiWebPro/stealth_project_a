"""Authoritative single timeline-entry overview repository.

The snapshot is derived fresh from the same authoritative timeline derivation as
``TimelineRepository.timeline`` (which backs ``GET /timeline`` and
``GET /timeline/stats``) on every call: there is no second index to drift and
removing the router leaves no collection behind. The entry is found by its stable
``<kind>:<uuid>`` composite key; its project-scoped ``by_kind`` buckets and totals
use the exact canonical derivation as ``/timeline/stats``, and its sibling page
reuses the canonical ``TimelineEntry`` wire shape, so the views cannot disagree.

A malformed key (unknown kind prefix or non-UUID entity id) raises
``InvalidRequestError`` for the shared 422 envelope; a well-formed key with no
matching live entry raises ``NotFoundError`` for the shared 404
``timeline_entry_not_found`` envelope. Bounds validation happens at the router.

Mirrors ``frontend/src/types/timelineOverview.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..errors import InvalidRequestError, NotFoundError
from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.timeline import TimelineKind, TimelineKindCount
from ..schemas.timeline_overview import TimelineOverview, TimelineOverviewCounts
from ..storage.base import Collections, DocumentStore
from .asset_feed import _UNKNOWN_PROJECT_NAME
from .base import BaseRepository
from .timeline import TimelineRepository

_KINDS = tuple(get_args(TimelineKind))
# The feed caps its page at the HTTP layer (Query le=100); the repository itself
# has no cap, so an effectively unlimited limit yields every derived entry.
_ALL_ENTRIES = 10**9


class TimelineOverviewRepository(BaseRepository):
    def __init__(self, store: DocumentStore, timeline: TimelineRepository, clock=utcnow) -> None:
        super().__init__(store, clock)
        self.timeline = timeline

    def overview(self, entry_key: str, *, recent_limit: int = 5) -> TimelineOverview:
        """Build a fresh snapshot for one timeline entry."""
        prefix, separator, raw_entity = entry_key.partition(":")
        if separator == "" or prefix not in _KINDS:
            raise InvalidRequestError(
                f"Malformed timeline entry key '{entry_key}'.",
                code="validation_error",
                details=[("entry_key", "Expected '<kind>:<uuid>' with a known kind")],
            )
        try:
            UUID(raw_entity)
        except ValueError as exc:
            raise InvalidRequestError(
                f"Malformed timeline entry key '{entry_key}'.",
                code="validation_error",
                details=[("entry_key", "Expected a UUID after the kind prefix")],
            ) from exc

        # Reuse the canonical feed derivation so this view cannot drift from
        # /timeline and /timeline/stats (no second index to maintain).
        feed = self.timeline.timeline(limit=_ALL_ENTRIES)
        entries = feed.items
        entry = next((candidate for candidate in entries if candidate.id == UUID(raw_entity) and candidate.kind == prefix), None)
        if entry is None:
            raise NotFoundError("timeline entry", entry_key, code="timeline_entry_not_found")

        project_names = {
            candidate.id: candidate.name
            for candidate in self._load_all(Collections.PROJECTS, Project)
        }
        project_entries = [
            candidate for candidate in entries if candidate.project_id == entry.project_id
        ]

        kind_counts: Counter[str] = Counter(item.kind for item in project_entries)
        by_kind = [
            TimelineKindCount(kind=kind, count=kind_counts.get(kind, 0))
            for kind in _KINDS
        ]
        counts = TimelineOverviewCounts(
            project_entries=len(project_entries),
            project_kinds=len({item.kind for item in project_entries}),
            workspace_entries=feed.total,
            by_kind=by_kind,
        )

        siblings = sorted(
            project_entries,
            key=lambda item: (item.occurred_at, item.kind, str(item.id)),
            reverse=True,
        )

        return TimelineOverview(
            entry_key=entry_key,
            kind=entry.kind,
            entry_id=entry.id,
            project_id=entry.project_id,
            project_name=(
                project_names.get(entry.project_id, _UNKNOWN_PROJECT_NAME)
                if entry.project_id is not None
                else _UNKNOWN_PROJECT_NAME
            ),
            occurred_at=entry.occurred_at,
            label=entry.label,
            detail=entry.detail,
            tone=entry.tone,
            counts=counts,
            recent_entries=siblings[:recent_limit],
            generated_at=self.clock(),
        )


__all__ = ["TimelineOverviewRepository"]
