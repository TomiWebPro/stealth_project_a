"""Authoritative orchestration-domain overview contracts.

The orchestration UI needs one compact snapshot for an "automation" dashboard
card: whole-scope plan/run/step/job totals, the same zero-filled lifecycle-stage
and per-project breakdowns ``GET /orchestration/stats`` computes, and a few
newest plans/runs from ``GET /orchestration/feed``. Requesting those separately
would mean two round trips and a chance of reading them at different times;
deriving the combined view on the backend — where the plan/run stores are
authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative orchestration stores on every
call: there is no second index to drift and removing the router leaves no
collection behind. The counts and breakdowns describe the whole filtered scope and
are never bounded by ``recent_limit`` or ``kind``; only ``recent_items`` is a
bounded newest-first page and only it is narrowed by ``kind``. ``newest_plan_at``
and ``newest_run_at`` are the same signals ``/orchestration/stats`` reports (``None``
when the corresponding collection is empty). An optional ``project_id`` narrows the
entire snapshot to one project.

Mirrored in ``frontend/src/types/orchestrationOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .orchestration_feed import OrchestrationFeedItem
from .orchestration_stats import OrchestrationProjectCount, OrchestrationStageCount


class OrchestrationOverviewCounts(ContractModel):
    """Whole-scope plan/run/work totals derived from the authoritative stores."""

    plans: int = Field(ge=0)
    runs: int = Field(ge=0)
    steps: int = Field(ge=0)
    jobs_linked: int = Field(ge=0)


class OrchestrationOverview(ContractModel):
    """An orchestration-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_stage``, ``by_project`` and the two recency fields describe the
    whole filtered scope and agree with ``GET /orchestration/stats``;
    ``recent_items`` is a bounded newest-first page from ``GET /orchestration/feed``
    (optionally narrowed to plans or runs with ``kind``).
    """

    counts: OrchestrationOverviewCounts
    by_stage: list[OrchestrationStageCount] = Field(default_factory=list)
    by_project: list[OrchestrationProjectCount] = Field(default_factory=list)
    recent_items: list[OrchestrationFeedItem] = Field(default_factory=list)
    newest_plan_at: Timestamp | None = None
    newest_run_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "OrchestrationOverview",
    "OrchestrationOverviewCounts",
]
