"""Authoritative workspace activity-board contracts.

``GET /activity`` gives a newest-first stream of derived asset/publish/job/comment
events and ``GET /activity/{event_id}/overview`` gives one event's identity, joined
project context and project-scoped counts. A management table needs the per-event
view of *every* event in one bounded page; requesting those views one by one would
be an N+1 round-trip risk and could read them at different times. This snapshot
fills that gap: one filterable, newest-first page of per-event rows, each reusing
the canonical single-event overview derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative event derivation (the same
stores ``/activity`` and ``/activity/stats`` read) on every call: there is no second
index to maintain and removing the router leaves no collection behind. ``total``
and the ``by_kind`` breakdown describe the whole filtered scope and are never
bounded by ``limit``; only ``activities`` is a bounded page. ``by_kind`` is
zero-filled over every canonical activity kind using the same ``ActivityKindCount``
wire shape ``/activity/stats`` uses, so the breakdown agrees with that snapshot.

Mirrors ``frontend/src/types/workspaceActivity.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .activity import ActivityKind, ActivityTone
from .activity_overview import ActivityOverviewCounts
from .activity_stats import ActivityKindCount
from .common import ContractModel, NonEmptyStr, Timestamp


class WorkspaceActivityRow(ContractModel):
    """One activity event in the workspace board, derived from authoritative stores."""

    id: NonEmptyStr
    kind: ActivityKind
    project_id: UUID
    project_name: str
    actor_id: UUID
    label: NonEmptyStr
    detail: NonEmptyStr
    timestamp: Timestamp
    tone: ActivityTone
    counts: ActivityOverviewCounts


class WorkspaceActivityBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-activity-event snapshots.

    ``total`` and ``by_kind`` describe the whole filtered scope (after the optional
    kind/project filters) and agree with ``/activity/stats`` for the same scope;
    only ``activities`` is narrowed by ``limit``. The breakdown is zero-filled over
    every canonical activity kind.
    """

    activities: list[WorkspaceActivityRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_kind: list[ActivityKindCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceActivityBoard", "WorkspaceActivityRow"]
