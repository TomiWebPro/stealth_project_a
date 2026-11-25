"""Authoritative workspace statistics rollup contracts.

Every domain in the studio exposes its own ``GET /{domain}/stats`` snapshot, but
a command-center "at a glance" view needs all of them at once — fetching 23
stats endpoints one by one would be an N+1 round-trip risk and could read them at
different times. This snapshot fills that gap: one request for a zero-filled,
deterministic headline count per canonical domain, reusing those derivations
directly (no second index to drift; removing the router leaves no collection
behind).

The canonical ``WorkspaceStatsDomain`` literal is the single source for the
``domain`` filter and the zero-filled ``by_domain`` breakdown. ``total`` is the
sum of the headline counts across the whole (filtered) scope, before any client
side grouping, and is never bounded. The domain set mirrors the calendar's so a
client can reuse one domain vocabulary for both the heatmap and the rollup.

Mirrors ``frontend/src/types/workspaceStats.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp

WorkspaceStatsDomain = Literal[
    "activity",
    "asset",
    "collaboration",
    "comment",
    "conversation",
    "event",
    "extension",
    "job",
    "lineage",
    "membership",
    "message",
    "orchestration",
    "organization",
    "pipeline",
    "project",
    "publish",
    "retry",
    "search",
    "tag",
    "timeline",
    "upload",
    "user",
    "version",
]


class WorkspaceStatCount(ContractModel):
    """Headline count for one canonical domain."""

    domain: WorkspaceStatsDomain
    count: int = Field(ge=0)


class WorkspaceStats(ContractModel):
    """Zero-filled per-domain headline counts plus a whole-scope total.

    ``by_domain`` always contains every canonical domain in declaration order so
    a client can build filter chips without a second request. ``total`` is the
    sum of those counts over the whole filtered scope and is never bounded.
    """

    by_domain: list[WorkspaceStatCount] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "WorkspaceStatCount",
    "WorkspaceStats",
    "WorkspaceStatsDomain",
]
