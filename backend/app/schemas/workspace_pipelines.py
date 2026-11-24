"""Authoritative workspace pipeline-board contracts.

``GET /pipelines/feed`` gives a newest-first page of LoRA/shot/splat chains,
``GET /pipelines/{chain_id}/overview`` gives one chain's identity and whole-scope
job/asset counts, and ``GET /pipelines/stats`` gives chain/job/asset breakdowns.
A pipeline management table needs the per-chain view of *every* chain in one
bounded page; requesting those views one by one would be an N+1 round-trip risk
and could read them at different times. This snapshot fills that gap: one
filterable page of per-chain rows, each reusing the canonical single-chain
overview derivation so the board cannot drift from it.

Everything is computed fresh from the three authoritative chain stores on every
call: there is no second index to maintain and removing the router leaves no
collection behind. Rows follow the canonical ``/pipelines/feed`` descending
``(created_at, chain_id)`` order and ``total`` counts every chain in the filtered
scope before the bounded ``limit`` page. The ``by_kind``/``by_project``
breakdowns reuse the canonical ``PipelineKindStats``/``PipelineProjectCount``
wire shapes ``/pipelines/stats`` uses, so they agree with that snapshot for the
same optional ``project_id`` scope. That filter narrows the same derivation used
by ``/pipelines/feed`` and ``/pipelines/stats``, so rows, ``total`` and the
breakdowns all describe one consistent filtered scope while each row still
agrees with ``/pipelines/{chain_id}/overview``.

Mirrors ``frontend/src/types/workspacePipelines.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .chain_overview import ChainOverviewCounts
from .common import ContractModel, Timestamp
from .pipeline_stats import PipelineKind, PipelineKindStats, PipelineProjectCount


class WorkspacePipelineRow(ContractModel):
    """One pipeline chain in the workspace board, derived authoritatively."""

    chain_id: UUID
    project_id: UUID
    project_name: str
    kind: PipelineKind
    created_by: UUID
    created_at: Timestamp
    counts: ChainOverviewCounts


class WorkspacePipelineBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-chain snapshots.

    ``total`` counts every chain in the filtered scope before paging. The
    zero-filled ``by_kind``/``by_project`` breakdowns count chains/jobs/assets
    per canonical kind and chains per project (matching ``/pipelines/stats``);
    the optional ``project_id`` filter narrows rows, ``total`` and breakdowns
    together. Only ``chains`` is bounded by ``limit``.
    """

    chains: list[WorkspacePipelineRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_kind: list[PipelineKindStats] = Field(default_factory=list)
    by_project: list[PipelineProjectCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspacePipelineBoard", "WorkspacePipelineRow"]
