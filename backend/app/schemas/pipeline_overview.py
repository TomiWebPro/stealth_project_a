"""Authoritative pipeline-domain overview contracts.

The pipeline UI needs one compact snapshot for a "production" dashboard card:
whole-scope chain/job/asset totals, the same zero-filled per-kind and per-project
breakdowns ``GET /pipelines/stats`` computes, and a few newest chains from
``GET /pipelines/feed``. Requesting those separately would mean two round trips
and a chance of reading them at different times; deriving the combined view on
the backend — where the three chain collections are authoritative — keeps every
client reading the same numbers.

Everything is computed fresh from the authoritative chain stores on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts and breakdowns describe the whole filtered scope and are never
bounded by ``recent_limit``; only ``recent_chains`` is a bounded newest-first page.
``newest_chain_at`` is ``None`` when the scope holds no chains. An optional
``project_id`` narrows the entire snapshot to one project.

Mirrored in ``frontend/src/types/pipelineOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .pipeline_feed import PipelineFeedItem
from .pipeline_stats import PipelineKindStats, PipelineProjectCount


class PipelineOverviewCounts(ContractModel):
    """Whole-scope chain/job/asset totals derived from the authoritative chains."""

    chains: int = Field(ge=0)
    jobs: int = Field(ge=0)
    assets: int = Field(ge=0)


class PipelineOverview(ContractModel):
    """A pipeline-domain dashboard snapshot from the authoritative chain stores.

    ``counts``, ``by_kind`` and ``by_project`` describe the whole filtered scope
    and agree with ``GET /pipelines/stats``; ``recent_chains`` is a bounded
    newest-first page from ``GET /pipelines/feed``. ``newest_chain_at`` is the
    most recent chain creation time in scope (``None`` when there are no chains).
    """

    counts: PipelineOverviewCounts
    by_kind: list[PipelineKindStats] = Field(default_factory=list)
    by_project: list[PipelineProjectCount] = Field(default_factory=list)
    recent_chains: list[PipelineFeedItem] = Field(default_factory=list)
    newest_chain_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "PipelineOverview",
    "PipelineOverviewCounts",
]
