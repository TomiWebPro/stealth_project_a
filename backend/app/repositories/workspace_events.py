"""Authoritative workspace event-board repository.

The board reuses the canonical single-event derivation so it cannot drift:
``EventOverviewRepository.overview`` supplies each row's identity, joined job/
project context and whole-job event counts, reading the same authoritative
``JOB_EVENTS`` store this repository pages over. The zero-filled type breakdown
uses the canonical ``JobEventType`` literal and ``EventTypeCount`` type as
``/events/stats`` so the buckets are deterministic and match the event domain.
All reads are fresh on every call — there is no second index to maintain and
removing the router leaves no collection behind.

Each event is joined to its parent job from the authoritative ``JOBS`` store for
project attribution. Orphan events (whose job is missing or malformed) are
skipped, matching ``/events/feed`` and the project-scoped event-stats join.
Events are ordered by descending ``(timestamp, job_id, seq)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled type breakdown count the whole filtered scope before the ``limit``
page. The optional filters and ``limit`` bound are validated at the router
(shared 422 envelope); an unknown ``project_id`` raises ``NotFoundError`` for
the shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.event_stats import EventTypeCount
from ..schemas.operation import JobEvent, JobEventType
from ..schemas.workspace_events import WorkspaceEventBoard, WorkspaceEventRow
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .event_overview import EventOverviewRepository
from .event_stats import _TYPES
from .projects import ProjectRepository


class WorkspaceEventsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        event_overview: EventOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.event_overview = event_overview

    def board(
        self,
        *,
        type: JobEventType | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceEventBoard:
        """Build a fresh, per-event snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        # Join events to jobs for project attribution. A malformed or partial job
        # document cannot attribute its events, so those orphans are skipped
        # (same rule as /events/feed and project-scoped /events/stats).
        job_project: dict[UUID, UUID] = {}
        for doc in self.store.all(Collections.JOBS):
            try:
                job_id = UUID(str(doc["id"]))
                job_project[job_id] = UUID(str(doc["project_id"]))
            except (KeyError, TypeError, ValueError):
                continue

        candidates: list[JobEvent] = []
        for event in self._load_all(Collections.JOB_EVENTS, JobEvent):
            event_project_id = job_project.get(event.job_id)
            if event_project_id is None:
                continue
            if project_id is not None and event_project_id != project_id:
                continue
            if type is not None and event.type != type:
                continue
            candidates.append(event)

        candidates.sort(
            key=lambda event: (event.timestamp, str(event.job_id), event.seq),
            reverse=True,
        )

        type_counts = Counter(event.type for event in candidates)
        by_type = [
            EventTypeCount(type=current, count=type_counts.get(current, 0))
            for current in _TYPES
        ]

        rows: list[WorkspaceEventRow] = []
        for event in candidates[:limit]:
            # Reuse the canonical single-event derivation so each row agrees with
            # GET /jobs/{job_id}/events/{seq}/overview; its whole-job counts are
            # shared with /events/stats. recent_limit=0 avoids materialising the
            # sibling page (which is not part of a board row).
            overview = self.event_overview.overview(
                event.job_id, event.seq, recent_limit=0
            )
            rows.append(
                WorkspaceEventRow(
                    job_id=overview.job_id,
                    seq=overview.seq,
                    type=overview.type,
                    operation_id=overview.operation_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    status=overview.status,
                    progress=overview.progress,
                    message=overview.message,
                    asset_id=overview.asset_id,
                    error=overview.error,
                    timestamp=overview.timestamp,
                    counts=overview.counts,
                )
            )

        return WorkspaceEventBoard(
            events=rows,
            total=len(candidates),
            by_type=by_type,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceEventsRepository"]
