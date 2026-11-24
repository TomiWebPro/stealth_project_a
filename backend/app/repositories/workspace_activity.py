"""Authoritative workspace activity-board repository.

The board reuses the canonical single-event derivation so it cannot drift:
``ActivityOverviewRepository.overview`` supplies each row's identity, joined project
context and project-scoped counts, reading the same authoritative event derivation
``ActivityRepository.feed`` (which backs ``/activity`` and ``/activity/stats``) uses.
The zero-filled kind breakdown uses the canonical ``ActivityKind`` literal and
``ActivityKindCount`` wire shape as ``/activity/stats``. All reads are fresh on every
call — there is no second index to maintain and removing the router leaves no
collection behind.

Events arrive newest-first with a deterministic ``(timestamp, id)`` tie-break from
the authoritative feed. Optional ``kind``/``project_id`` filters narrow the scope;
``total`` and the zero-filled ``by_kind`` breakdown count the whole filtered scope
before the ``limit`` page. Filters and ``limit`` are validated at the router (shared
422 envelope); an unknown ``project_id`` raises ``NotFoundError`` for the shared 404
envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.activity import ActivityKind
from ..schemas.activity_stats import ActivityKindCount
from ..schemas.common import utcnow
from ..schemas.workspace_activity import WorkspaceActivityBoard, WorkspaceActivityRow
from ..storage.base import DocumentStore
from .activity import ActivityRepository
from .activity_overview import ActivityOverviewRepository
from .base import BaseRepository
from .projects import ProjectRepository

_KINDS = tuple(get_args(ActivityKind))
# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every derived event in the filtered scope.
_ALL_EVENTS = 10**9


class WorkspaceActivityRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        activity: ActivityRepository,
        activity_overview: ActivityOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.activity = activity
        self.activity_overview = activity_overview

    def board(
        self,
        *,
        kind: ActivityKind | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceActivityBoard:
        """Build a fresh, per-event snapshot page from the authoritative derivation."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        # Reuse the canonical feed derivation so this board cannot drift from
        # /activity or /activity/stats. Unbounded here; the router bounds `limit`.
        feed = self.activity.feed(project_id=project_id, kind=kind, limit=_ALL_EVENTS)
        events = feed.events

        kind_counts = Counter(event.kind for event in events)
        by_kind = [
            ActivityKindCount(kind=current, count=kind_counts.get(current, 0))
            for current in _KINDS
        ]

        rows: list[WorkspaceActivityRow] = []
        for event in events[:limit]:
            # Reuse the canonical single-event derivation so each row agrees with
            # GET /activity/{event_id}/overview. Its whole-project counts are shared
            # with /activity/stats. recent_limit=0 avoids materialising the sibling
            # page (which is not part of a board row).
            overview = self.activity_overview.overview(event.id, recent_limit=0)
            rows.append(
                WorkspaceActivityRow(
                    id=overview.id,
                    kind=overview.kind,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    actor_id=overview.actor_id,
                    label=overview.label,
                    detail=overview.detail,
                    timestamp=overview.timestamp,
                    tone=overview.tone,
                    counts=overview.counts,
                )
            )

        return WorkspaceActivityBoard(
            activities=rows,
            total=feed.total,
            by_kind=by_kind,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceActivityRepository"]
