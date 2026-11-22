"""Authoritative upload-domain overview repository.

The overview combines two existing authoritative projections so it cannot drift:
``UploadStatsRepository.stats`` supplies the whole-scope ticket/byte totals, the
zero-filled pending/complete and per-project breakdowns and the recency signal,
while ``UploadFeedRepository.feed`` supplies the bounded newest-first recent
tickets (with joined project names). Both read the same ``UPLOADS`` collection,
so there is no second index to maintain and removing this router leaves no
collection behind.

Only ``recent_uploads`` is bounded by ``recent_limit``; the counts, breakdowns
and recency signal always describe the whole filtered scope. An unknown
``project_id`` raises ``NotFoundError`` through both derivations so the shared
404 envelope is used; bound validation happens at the router (shared 422
envelope).

Mirrors ``frontend/src/types/uploadDomainOverview.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.upload_domain_overview import (
    UploadDomainOverview,
    UploadDomainOverviewCounts,
)
from .base import BaseRepository
from .upload_feed import UploadFeedRepository
from .upload_stats import UploadStatsRepository


class UploadDomainOverviewRepository(BaseRepository):
    def __init__(
        self,
        stats: UploadStatsRepository,
        feed: UploadFeedRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(feed.store, clock)
        self.stats = stats
        self.feed = feed

    def overview(
        self,
        *,
        project_id: UUID | None = None,
        recent_limit: int = 5,
    ) -> UploadDomainOverview:
        """Build a fresh upload snapshot combining the stats and feed views."""
        # Both derivations scope identically to project_id and read the same
        # UPLOADS store; the feed returns newest-first (created_at, upload_id)
        # with a stable id tie-break.
        feed = self.feed.feed(project_id=project_id, limit=recent_limit)
        stats = self.stats.stats(project_id=project_id)

        return UploadDomainOverview(
            counts=UploadDomainOverviewCounts(
                total_tickets=stats.total_tickets,
                pending=stats.pending,
                completed=stats.completed,
                bytes_uploaded=stats.bytes_uploaded,
            ),
            by_status=stats.by_status,
            by_project=stats.by_project,
            recent_uploads=feed.items,
            newest_upload_at=stats.newest_upload_at,
            generated_at=self.clock(),
        )


__all__ = ["UploadDomainOverviewRepository"]
