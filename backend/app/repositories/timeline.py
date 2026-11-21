"""Authoritative unified workspace timeline repository.

The timeline is derived fresh on every call from the same authoritative
collections the individual ``/feed`` endpoints and the core routers read and
write — there is no persisted feed, no second index and no materialised projection
to drift. Removing the router leaves no collection behind.

Each supported kind is projected onto one compact ``TimelineEntry`` from its own
store:

* ``project`` — ``PROJECTS`` (recency = ``created_at``);
* ``asset`` — ``ASSETS`` (recency = ``created_at``; soft-deleted excluded,
  matching ``/assets`` and ``/assets/stats``);
* ``job`` — ``JOBS`` (recency = ``created_at``);
* ``conversation`` — ``CONVERSATIONS`` (recency = ``updated_at``);
* ``message`` — ``MESSAGES`` joined to its parent conversation for project
  attribution (orphans skipped, matching ``/messages/feed``);
* ``comment`` — ``COMMENTS`` (recency = ``created_at``);
* ``upload`` — ``UPLOADS`` (recency = ``created_at``).

Entries are ordered by descending ``(occurred_at, kind, id)`` so the newest item
comes first with a stable, deterministic tie-break across the in-memory and
SQLite adapters. ``total`` and the zero-filled ``by_kind`` breakdown count the
whole filtered scope before the ``limit`` page is applied. An unknown
``project_id`` raises ``NotFoundError`` for the shared 404 envelope; bounds and
the ``kind`` filter are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/timeline.ts`` contracts.
"""

from __future__ import annotations

from typing import get_args
from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.auth import Project
from ..schemas.common import utcnow
from ..schemas.conversation import Conversation, Message
from ..schemas.operation import Job
from ..schemas.orchestration import Comment
from ..schemas.timeline import (
    Timeline,
    TimelineEntry,
    TimelineKind,
    TimelineKindCount,
    TimelineTone,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository
from .uploads import UploadRecord

_KINDS = tuple(get_args(TimelineKind))
_PREVIEW_CHARS = 160


def _preview(text: str) -> str:
    """Whitespace-normalise and truncate a display preview."""
    cleaned = " ".join(text.split())
    return cleaned if len(cleaned) <= _PREVIEW_CHARS else cleaned[:_PREVIEW_CHARS] + "…"


def _job_tone(status: str) -> TimelineTone:
    if status == "succeeded":
        return "success"
    if status in {"failed", "canceled"}:
        return "danger"
    if status == "running":
        return "accent"
    return "info"


def _asset_tone(status: str) -> TimelineTone:
    if status == "failed":
        return "danger"
    if status == "processing":
        return "accent"
    if status == "pending":
        return "warning"
    return "success"


def _upload_tone(status: str) -> TimelineTone:
    return "success" if status == "complete" else "warning"


class TimelineRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects

    def timeline(
        self,
        *,
        kind: TimelineKind | None = None,
        project_id: UUID | None = None,
        limit: int = 50,
    ) -> Timeline:
        """Build the newest-first unified timeline, optionally scoped."""
        if project_id is not None:
            # Unknown-but-well-formed id uses the shared 404 envelope.
            self.projects.get_or_raise(project_id)

        def in_scope(entity_project_id: UUID) -> bool:
            return project_id is None or entity_project_id == project_id

        entries: list[TimelineEntry] = []

        if kind in (None, "project"):
            for project in self._load_all(Collections.PROJECTS, Project):
                if not in_scope(project.id):
                    continue
                entries.append(
                    TimelineEntry(
                        kind="project",
                        id=project.id,
                        project_id=project.id,
                        occurred_at=project.created_at,
                        label=project.name,
                        detail=project.description,
                        tone="info",
                    )
                )

        if kind in (None, "asset"):
            for asset in self._load_all(Collections.ASSETS, Asset):
                if asset.status == "deleted" or not in_scope(asset.project_id):
                    continue
                entries.append(
                    TimelineEntry(
                        kind="asset",
                        id=asset.id,
                        project_id=asset.project_id,
                        occurred_at=asset.created_at,
                        label=asset.name,
                        detail=f"{asset.type} · v{asset.version}",
                        tone=_asset_tone(asset.status),
                    )
                )

        if kind in (None, "job"):
            for job in self._load_all(Collections.JOBS, Job):
                if not in_scope(job.project_id):
                    continue
                entries.append(
                    TimelineEntry(
                        kind="job",
                        id=job.id,
                        project_id=job.project_id,
                        occurred_at=job.created_at,
                        label=job.operation_id,
                        detail=f"attempt {job.attempt}",
                        tone=_job_tone(job.status),
                    )
                )

        if kind in (None, "conversation"):
            for conversation in self._load_all(Collections.CONVERSATIONS, Conversation):
                if not in_scope(conversation.project_id):
                    continue
                entries.append(
                    TimelineEntry(
                        kind="conversation",
                        id=conversation.id,
                        project_id=conversation.project_id,
                        occurred_at=conversation.updated_at,
                        label=conversation.title,
                        detail=f"{conversation.message_count} messages",
                        tone="info",
                    )
                )

        if kind in (None, "message"):
            conversations = {
                conversation.id: conversation
                for conversation in self._load_all(Collections.CONVERSATIONS, Conversation)
            }
            for message in self._load_all(Collections.MESSAGES, Message):
                conversation = conversations.get(message.conversation_id)
                if conversation is None or not in_scope(conversation.project_id):
                    # Orphan message: no parent conversation to attribute — skip.
                    continue
                entries.append(
                    TimelineEntry(
                        kind="message",
                        id=message.id,
                        project_id=conversation.project_id,
                        occurred_at=message.created_at,
                        label=f"{message.role} message",
                        detail=_preview(message.content),
                        tone="neutral",
                    )
                )

        if kind in (None, "comment"):
            for comment in self._load_all(Collections.COMMENTS, Comment):
                if not in_scope(comment.project_id):
                    continue
                entries.append(
                    TimelineEntry(
                        kind="comment",
                        id=comment.id,
                        project_id=comment.project_id,
                        occurred_at=comment.created_at,
                        label="Comment",
                        detail=_preview(comment.body),
                        tone="neutral",
                    )
                )

        if kind in (None, "upload"):
            for record in self._load_all(Collections.UPLOADS, UploadRecord):
                if not in_scope(record.project_id):
                    continue
                entries.append(
                    TimelineEntry(
                        kind="upload",
                        id=record.upload_id,
                        project_id=record.project_id,
                        occurred_at=record.created_at,
                        label=record.filename,
                        detail=record.status,
                        tone=_upload_tone(record.status),
                    )
                )

        entries.sort(
            key=lambda entry: (entry.occurred_at, entry.kind, str(entry.id)),
            reverse=True,
        )

        counts = {current: 0 for current in _KINDS}
        for entry in entries:
            counts[entry.kind] += 1
        by_kind = [
            TimelineKindCount(kind=current, count=counts[current]) for current in _KINDS
        ]

        return Timeline(
            items=entries[:limit],
            total=len(entries),
            by_kind=by_kind,
            generated_at=self.clock(),
        )


__all__ = ["TimelineRepository", "_KINDS", "_preview"]
