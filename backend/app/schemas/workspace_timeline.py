"""Authoritative workspace timeline-board contracts.

``GET /timeline`` gives a newest-first cross-domain stream,
``GET /timeline/stats`` aggregates that stream into zero-filled kind buckets and
``GET /timeline/{entry_key}/overview`` profiles a single entry. A monitoring table
needs the per-entry view of *every* entry in one bounded page; fetching each
overview one by one would be an N+1 round-trip risk and could read them at
different times. This snapshot fills that gap: one filterable page of per-entry
rows, each carrying the joined project context and the project-scoped count block
reused from the single-entry overview so the board cannot drift from it.

Everything is computed fresh from the authoritative timeline derivation on every
call (via the canonical feed, stats and overview derivations): there is no second
index to maintain and removing the router leaves no collection behind. Rows follow
the canonical ``/timeline`` descending ``(occurred_at, kind, id)`` order and
``total`` counts every entry in the filtered scope before the bounded ``limit``
page. The zero-filled ``by_kind`` breakdown reuses the canonical
``TimelineKindCount`` wire shape ``/timeline/stats`` uses, so it agrees with that
snapshot for the same optional ``project_id`` scope; the optional ``kind`` filter
narrows rows and ``total`` only. An unknown ``project_id`` uses the shared 404
envelope, matching the feed.

Mirrors ``frontend/src/types/workspaceTimeline.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .timeline import TimelineKind, TimelineKindCount, TimelineTone
from .timeline_overview import TimelineOverviewCounts


class WorkspaceTimelineRow(ContractModel):
    """One cross-domain entry in the workspace timeline board, derived authoritatively."""

    kind: TimelineKind
    entry_id: UUID
    project_id: UUID | None = None
    project_name: str
    occurred_at: Timestamp
    label: str
    detail: str | None = None
    tone: TimelineTone = "neutral"
    counts: TimelineOverviewCounts


class WorkspaceTimelineBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-entry snapshots.

    ``total`` counts every entry in the filtered scope before paging. The
    zero-filled ``by_kind`` breakdown describes the whole ``project_id`` scope
    (matching ``/timeline/stats``); the optional ``kind`` filter narrows rows and
    ``total`` only. Only ``entries`` is bounded by ``limit``.
    """

    entries: list[WorkspaceTimelineRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_kind: list[TimelineKindCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceTimelineBoard", "WorkspaceTimelineRow"]
