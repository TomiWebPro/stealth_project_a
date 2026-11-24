"""Authoritative workspace event-board contracts.

``GET /events/feed`` gives a newest-first stream of job events and
``GET /jobs/{job_id}/events/{seq}/overview`` gives one event's identity, joined
job/project context and whole-job event counts. A management table needs the
per-event view of *every* event in one bounded page; requesting those views one
by one would be an N+1 round-trip risk and could read them at different times.
This snapshot fills that gap: one filterable, newest-first page of per-event
rows, each reusing the canonical single-event overview derivation so the board
cannot drift from ``/jobs/{job_id}/events/{seq}/overview``.

Everything is computed fresh from the authoritative ``JOB_EVENTS`` store on every
call: there is no second index to maintain and removing the router leaves no
collection behind. ``total`` and the zero-filled ``by_type`` breakdown describe
the whole filtered scope and are never bounded by ``limit``; only ``events`` is a
bounded page. ``by_type`` buckets events by their canonical ``JobEventType``
over the same ``EventTypeCount`` wire shape ``/events/stats`` uses.

Mirrors ``frontend/src/types/workspaceEvents.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .event_overview import EventOverviewCounts
from .event_stats import EventTypeCount
from .operation import JobError, JobEventType, JobStatus


class WorkspaceEventRow(ContractModel):
    """One job event in the workspace board, derived from authoritative stores."""

    job_id: UUID
    seq: int = Field(ge=0)
    type: JobEventType
    operation_id: str
    project_id: UUID
    project_name: str
    status: JobStatus | None = None
    progress: float | None = Field(default=None, ge=0.0, le=1.0)
    message: str | None = None
    asset_id: UUID | None = None
    error: JobError | None = None
    timestamp: Timestamp
    counts: EventOverviewCounts


class WorkspaceEventBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-event snapshots.

    ``total`` and ``by_type`` describe the whole filtered scope (after the
    optional type/project filters) and agree with ``/events/stats`` for the
    unfiltered scope; only ``events`` is narrowed by ``limit``. The breakdown is
    zero-filled over the canonical event-type order.
    """

    events: list[WorkspaceEventRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_type: list[EventTypeCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceEventBoard", "WorkspaceEventRow"]
