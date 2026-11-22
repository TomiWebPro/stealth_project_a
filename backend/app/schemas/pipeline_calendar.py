"""Authoritative production-pipeline calendar contracts.

``GET /pipelines/feed`` projects LoRA/shot/splat chains newest-first and
``GET /pipelines/stats`` aggregates them, but neither groups them into calendar
days — the shape a "daily pipeline activity" heatmap needs. This snapshot fills
that gap: chains are bucketed by the UTC calendar day of their ``created_at``,
each day carrying a zero-filled per-kind breakdown, plus whole-scope totals and
newest-chain recency.

Everything is derived fresh from the same authoritative pipeline-feed
derivation as ``GET /pipelines/feed`` on every call (no second index to drift;
removing the router leaves no collection behind). ``by_kind`` uses the canonical
``PipelineKind`` from ``/pipelines/stats`` so every chain contributes to exactly
one bucket and the two views cannot disagree. Only days that actually contain
chains are returned — a client can map them onto a calendar grid where absent
days have zero activity — and they are ordered newest-first by ISO date for
deterministic cross-backend paging. ``total`` (active days), ``total_chains``
and ``by_kind`` describe the whole filtered scope before the ``limit`` page.

Optional ``project_id``/``kind`` scopes narrow the same derivation; an unknown
project uses the shared 404 envelope and invalid filters/limit the shared 422
envelope at the router.

Mirrors ``frontend/src/types/pipelineCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .pipeline_stats import PipelineKind


class PipelineCalendarKindCount(ContractModel):
    """Number of pipeline chains of one canonical kind."""

    kind: PipelineKind
    count: int = Field(ge=0)


class PipelineCalendarDay(ContractModel):
    """Chains recorded on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_kind: list[PipelineCalendarKindCount] = Field(default_factory=list)


class PipelineCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope chain totals.

    ``total`` is the number of distinct active days and ``total_chains`` the
    number of chains in scope, both before the ``limit`` page. ``by_kind`` is a
    zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_chain_at`` is ``None`` when there are no chains in scope.
    """

    days: list[PipelineCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_chains: int = Field(ge=0)
    by_kind: list[PipelineCalendarKindCount] = Field(default_factory=list)
    newest_chain_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "PipelineCalendar",
    "PipelineCalendarDay",
    "PipelineCalendarKindCount",
]
