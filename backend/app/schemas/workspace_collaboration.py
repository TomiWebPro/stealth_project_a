"""Authoritative workspace collaboration-board contracts.

``GET /collaboration/feed`` gives a newest-first page of presence/comment signals,
``GET /collaboration/{signal_key}/overview`` profiles a single one, and
``GET /collaboration/stats`` gives the workspace-wide presence-state breakdown. A
collaboration monitoring table needs the per-signal view of *every* signal in one
bounded page; requesting those views one by one would be an N+1 round-trip risk
and could read them at different times. This snapshot fills that gap: one
filterable page of per-signal rows, each carrying the joined project context and
the project-scoped count block reused from the single-signal overview so the board
cannot drift from it.

Everything is computed fresh from the authoritative presence/comment stores on
every call (via the canonical feed, stats and overview derivations): there is no
second index to maintain and removing the router leaves no collection behind.
Rows follow the canonical ``/collaboration/feed`` descending
``(occurred_at, signal_id, signal, project_id)`` order and ``total`` counts every
signal in the filtered scope before the bounded ``limit`` page. The zero-filled
``by_state`` breakdown reuses the canonical ``PresenceStateCount`` wire shape
``/collaboration/stats`` uses, so it agrees with that snapshot for the same
optional ``project_id`` scope; the optional ``signal`` filter narrows rows and
``total`` only. An unknown ``project_id`` uses the shared 404 envelope, matching
the feed.

Mirrors ``frontend/src/types/workspaceCollaboration.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .collaboration_feed import CollaborationFeedItem, CollaborationSignal
from .collaboration_overview import CollaborationOverviewCounts
from .collaboration_stats import PresenceStateCount
from .common import ContractModel, Timestamp
from .orchestration import PresenceState


class WorkspaceCollaborationRow(ContractModel):
    """One collaboration signal in the workspace board, derived authoritatively."""

    signal_id: UUID
    signal: CollaborationSignal
    project_id: UUID
    project_name: str
    actor_id: UUID
    state: PresenceState | None = None
    body: str | None = None
    asset_id: UUID | None = None
    occurred_at: Timestamp
    counts: CollaborationOverviewCounts


class WorkspaceCollaborationBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-signal snapshots.

    ``total`` counts every signal in the filtered scope before paging. The
    zero-filled ``by_state`` breakdown describes the whole ``project_id`` scope
    (matching ``/collaboration/stats``); the optional ``signal`` filter narrows
    rows and ``total`` only. Only ``signals`` is bounded by ``limit``.
    """

    signals: list[WorkspaceCollaborationRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_state: list[PresenceStateCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceCollaborationBoard", "WorkspaceCollaborationRow"]
