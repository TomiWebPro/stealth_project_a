"""Authoritative workspace orchestration-board contracts.

``GET /orchestration/feed`` gives a newest-first stream of plans and runs,
``GET /orchestration/stats`` aggregates that stream into zero-filled stage buckets
and ``GET /orchestration/{plans,runs}/{id}/overview`` profiles a single entry. A
management table needs the per-entry view of *every* plan/run in one bounded page;
requesting those overviews one by one would be an N+1 round-trip risk and could
read them at different times. This snapshot fills that gap: one filterable page
of per-entry rows, each carrying the whole-entry count block reused from the
matching single-entry overview so the board cannot drift from it.

Everything is computed fresh from the authoritative plan/run derivations on every
call (via the canonical feed, stats and plan/run overview derivations): there is
no second index to maintain and removing the router leaves no collection behind.
Rows follow the canonical ``/orchestration/feed`` descending
``(created_at, kind, id)`` order and ``total`` counts every entry in the filtered
scope before the bounded ``limit`` page. The zero-filled ``by_stage`` breakdown
reuses the canonical ``OrchestrationStageCount`` wire shape ``/orchestration/stats``
uses, so it agrees with that snapshot for the same optional ``project_id`` scope;
the optional ``kind`` filter narrows rows and ``total`` only. An unknown
``project_id`` uses the shared 404 envelope, matching the feed.

Each row carries exactly one of ``plan_counts``/``run_counts`` (matching its
``kind``): a plan row reuses ``/orchestration/plans/{id}/overview`` and a run row
reuses ``/orchestration/runs/{id}/overview``. Both reuse those canonical count
contracts directly so no count dimension is approximated.

Mirrors ``frontend/src/types/workspaceOrchestration.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .orchestration import OrchestrationStage
from .orchestration_feed import OrchestrationFeedKind
from .orchestration_stats import OrchestrationStageCount
from .plan_overview import PlanOverviewCounts
from .run_overview import RunOverviewCounts


class WorkspaceOrchestrationRow(ContractModel):
    """One plan or run in the workspace board, derived authoritatively."""

    id: UUID
    kind: OrchestrationFeedKind
    plan_id: UUID
    run_id: UUID | None = None
    project_id: UUID
    project_name: str
    goal: str | None = None
    stage: OrchestrationStage | None = None
    created_at: Timestamp
    plan_counts: PlanOverviewCounts | None = None
    run_counts: RunOverviewCounts | None = None


class WorkspaceOrchestrationBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-entry snapshots.

    ``total`` counts every entry in the filtered scope before paging. The
    zero-filled ``by_stage`` breakdown describes the whole ``project_id`` scope
    (matching ``/orchestration/stats``); the optional ``kind`` filter narrows rows
    and ``total`` only. Only ``entries`` is bounded by ``limit``.
    """

    entries: list[WorkspaceOrchestrationRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_stage: list[OrchestrationStageCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceOrchestrationBoard", "WorkspaceOrchestrationRow"]
