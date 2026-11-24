"""Authoritative workspace upload-board repository.

The board reuses the canonical single-ticket derivation so it cannot drift:
``UploadOverviewRepository.overview`` supplies each row's identity, project
context, lifecycle/byte accounting and project activity counts, reading the same
authoritative ``UPLOADS`` store this repository pages over. The zero-filled
status breakdown uses the same canonical ``UploadStatus`` literal and
``UploadStatusCount`` type as ``UploadStatsRepository`` so the buckets match
``/uploads/stats``. All reads are fresh on every call — there is no second index
to maintain and removing the router leaves no collection behind.

Tickets are ordered by descending ``(created_at, upload_id)`` for a deterministic
newest-first page across the in-memory and SQLite adapters. ``total`` and the
zero-filled status breakdown count the whole filtered scope before the ``limit``
page. The optional filters and ``limit`` bound are validated at the router
(shared 422 envelope); an unknown ``project_id`` raises ``NotFoundError`` for the
shared 404 envelope.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.upload_stats import UploadStatus, UploadStatusCount
from ..schemas.workspace_uploads import (
    WorkspaceUploadBoard,
    WorkspaceUploadRow,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository
from .upload_overview import UploadOverviewRepository
from .uploads import UploadRecord

_STATUSES = get_args(UploadStatus)


class WorkspaceUploadsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        upload_overview: UploadOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.upload_overview = upload_overview

    def board(
        self,
        *,
        status: UploadStatus | None = None,
        project_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceUploadBoard:
        """Build a fresh, per-ticket snapshot page from the authoritative stores."""
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        records = [
            record
            for record in self._load_all(Collections.UPLOADS, UploadRecord)
            if (project_id is None or record.project_id == project_id)
            and (status is None or record.status == status)
        ]
        records.sort(
            key=lambda record: (record.created_at, str(record.upload_id)),
            reverse=True,
        )

        status_counts = Counter(record.status for record in records)
        by_status = [
            UploadStatusCount(status=current, count=status_counts.get(current, 0))
            for current in _STATUSES
        ]

        rows: list[WorkspaceUploadRow] = []
        for record in records[:limit]:
            # Reuse the canonical single-ticket derivation so each row agrees with
            # GET /uploads/{id}/overview; its whole-project counts are shared with
            # /uploads/stats. The overview's own generated_at is not part of a row.
            overview = self.upload_overview.overview(record.upload_id)
            rows.append(
                WorkspaceUploadRow(
                    upload_id=overview.upload_id,
                    project_id=overview.project_id,
                    project_name=overview.project_name,
                    filename=overview.filename,
                    content_type=overview.content_type,
                    status=overview.status,
                    declared_size=overview.declared_size,
                    size_bytes=overview.size_bytes,
                    bytes_remaining=overview.bytes_remaining,
                    progress=overview.progress,
                    expired=overview.expired,
                    created_at=overview.created_at,
                    expires_at=overview.expires_at,
                    counts=overview.counts,
                )
            )

        return WorkspaceUploadBoard(
            uploads=rows,
            total=len(records),
            by_status=by_status,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceUploadsRepository"]
