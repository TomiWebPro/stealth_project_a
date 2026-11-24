"""Authoritative workspace extension-board repository.

The board reuses the canonical single-extension derivation so it cannot drift:
``ExtensionOverviewRepository.overview`` supplies each row's manifest identity,
trust flags and declaration counts. Rows are paged from the same authoritative
extension feed ``ExtensionFeedRepository.feed`` (backing ``/extensions/feed`` and
``/extensions/stats``) reads; the zero-filled status/type breakdowns use the
canonical ``ExtensionStatus``/``ExtensionType`` literals and the
``ExtensionStatusCount``/``ExtensionTypeCount`` wire shapes ``/extensions/stats``
uses. All reads are fresh on every call — there is no second index to maintain and
removing the router leaves no collection behind.

Installations arrive newest-first with a deterministic ``(installed_at,
extension_id)`` tie-break from the authoritative feed (installations without a
recorded install time are skipped). ``total`` and the zero-filled breakdowns count
the whole filtered scope before the ``limit`` page. The optional ``type``/``status``
filters narrow that scope using the same canonical values the breakdown buckets;
filter and ``limit`` validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from collections import Counter
from typing import get_args

from ..schemas.common import utcnow
from ..schemas.extension_stats import ExtensionStatusCount, ExtensionTypeCount
from ..schemas.provider import ExtensionStatus, ExtensionType
from ..schemas.workspace_extensions import WorkspaceExtensionBoard, WorkspaceExtensionRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .extension_feed import ExtensionFeedRepository
from .extension_overview import ExtensionOverviewRepository

_STATUSES = tuple(get_args(ExtensionStatus))
_TYPES = tuple(get_args(ExtensionType))
# The feed caps its HTTP page (Query le=200); the repository itself has no cap, so
# an effectively unlimited limit yields every derived extension in the filtered scope.
_ALL_EXTENSIONS = 10**9


class WorkspaceExtensionsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        extension_feed: ExtensionFeedRepository,
        extension_overview: ExtensionOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.extension_feed = extension_feed
        self.extension_overview = extension_overview

    def board(
        self,
        *,
        type: ExtensionType | None = None,
        status: ExtensionStatus | None = None,
        limit: int = 20,
    ) -> WorkspaceExtensionBoard:
        """Build a fresh, per-extension snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /extensions/feed or /extensions/stats. Unbounded here; the router bounds `limit`.
        feed = self.extension_feed.feed(type=type, status=status, limit=_ALL_EXTENSIONS)
        items = feed.items

        status_counts = Counter(item.status for item in items)
        by_status = [
            ExtensionStatusCount(status=current, count=status_counts.get(current, 0))
            for current in _STATUSES
        ]
        type_counts = Counter(item.type for item in items)
        by_type = [
            ExtensionTypeCount(type=current, count=type_counts.get(current, 0))
            for current in _TYPES
        ]

        rows: list[WorkspaceExtensionRow] = []
        for item in items[:limit]:
            # Reuse the canonical single-extension derivation so each row agrees with
            # GET /extensions/{extension_id}/overview. The feed guarantees a recorded
            # install time, so the row's required installed_at is always present.
            overview = self.extension_overview.overview(item.extension_id)
            rows.append(
                WorkspaceExtensionRow(
                    extension_id=overview.extension_id,
                    manifest_id=overview.manifest_id,
                    name=overview.name,
                    version=overview.version,
                    publisher=overview.publisher,
                    type=overview.type,
                    status=overview.status,
                    signed=overview.signed,
                    verified=overview.verified,
                    installed_at=item.installed_at,
                    counts=overview.counts,
                )
            )

        return WorkspaceExtensionBoard(
            extensions=rows,
            total=len(items),
            by_status=by_status,
            by_type=by_type,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceExtensionsRepository"]
