"""Authoritative workspace operation-board repository.

The board reuses the canonical operation derivations so it cannot drift:
``OperationOverviewRepository.overview`` supplies each row's catalog identity,
shape, provider bindings and coverage counts, while rows are paged from the same
authoritative catalog feed ``OperationFeedRepository.feed`` (backing
``/operations/feed``), which orders operations deterministically by ascending
``(title, operation_id)``. The zero-filled ``by_output_type``/``by_input_type``
breakdowns are taken verbatim from ``OperationStatsRepository.stats`` (backing
``/operations/stats``) so the board agrees with that snapshot for the same
optional ``streaming``/``provider_id`` scope. All reads are fresh on every call —
there is no second index to maintain and removing the router leaves no collection
behind.

``total`` counts every catalog operation in the filtered scope before the ``limit``
page. The optional ``streaming``/``provider_id`` filters narrow the same derivation
used by ``OperationFeedRepository.feed`` (backing ``/operations/feed``) and
``OperationStatsRepository.stats`` (backing ``/operations/stats``), so rows, total
and breakdowns all describe one consistent filtered scope; each row still agrees
with ``/operations/{operation_id}/overview``. Filter and ``limit`` validation
happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from ..schemas.common import utcnow
from ..schemas.workspace_operations import WorkspaceOperationBoard, WorkspaceOperationRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .operation_feed import OperationFeedRepository
from .operation_overview import OperationOverviewRepository
from .operation_stats import OperationStatsRepository

# The feed is derived from a static catalog with no second index, so an
# effectively unlimited limit yields every operation in scope.
_ALL_OPERATIONS = 10**9


class WorkspaceOperationsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        operation_feed: OperationFeedRepository,
        operation_overview: OperationOverviewRepository,
        operation_stats: OperationStatsRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.operation_feed = operation_feed
        self.operation_overview = operation_overview
        self.operation_stats = operation_stats

    def board(
        self,
        *,
        streaming: bool | None = None,
        provider_id: str | None = None,
        limit: int = 20,
    ) -> WorkspaceOperationBoard:
        """Build a fresh, per-operation snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /operations/feed (including its optional filters). Unbounded here so
        # `total` is the whole filtered scope; the router bounds `limit`.
        feed = self.operation_feed.feed(
            streaming=streaming, provider_id=provider_id, limit=_ALL_OPERATIONS
        )
        # Reuse the canonical stats derivation so the (filtered) breakdowns are
        # byte-for-byte the wire shapes /operations/stats emits.
        stats = self.operation_stats.stats(streaming=streaming, provider_id=provider_id)

        rows: list[WorkspaceOperationRow] = []
        for item in feed.items[:limit]:
            # Feed items come from the authoritative catalog, so the overview is
            # always resolvable here. Reuse it verbatim for identity, shape,
            # bindings and counts so each row agrees with
            # GET /operations/{operation_id}/overview.
            overview = self.operation_overview.overview(item.operation_id)
            rows.append(
                WorkspaceOperationRow(
                    operation_id=overview.operation_id,
                    title=overview.title,
                    description=overview.description,
                    schema_version=overview.schema_version,
                    input_types=overview.input_types,
                    output_types=overview.output_types,
                    setting_keys=overview.setting_keys,
                    streaming=overview.streaming,
                    provider_ids=overview.provider_ids,
                    provider_bindings=overview.provider_bindings,
                    counts=overview.counts,
                )
            )

        return WorkspaceOperationBoard(
            operations=rows,
            total=feed.total,
            by_output_type=stats.by_output_type,
            by_input_type=stats.by_input_type,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceOperationsRepository"]
