"""Authoritative workspace activity-trend directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"is each domain heating up or cooling down". This directory fills that gap: a
recent-window vs. prior-window record count per canonical domain, reusing those
calendar derivations directly (no second index to drift; removing the router
leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed and peak directories so a client can
reuse its filter chips. ``WorkspaceTrend`` is the single direction vocabulary.
Every bucket is emitted in declaration order; the three whole-scope values
describe the whole filtered scope and are never bounded.

Mirrors ``frontend/src/types/workspaceTrends.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceTrend = Literal["inactive", "new", "up", "down", "flat"]


class WorkspaceTrendEntry(ContractModel):
    """Recent-vs-prior activity of one domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    recent_count: int = Field(ge=0)
    prior_count: int = Field(ge=0)
    trend: WorkspaceTrend
    change_percent: float


class WorkspaceTrends(ContractModel):
    """Zero-filled per-domain trend directory with whole-scope values."""

    trends: list[WorkspaceTrendEntry] = Field(default_factory=list)
    total_recent: int = Field(ge=0)
    total_prior: int = Field(ge=0)
    trending_up: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "WorkspaceTrend",
    "WorkspaceTrendEntry",
    "WorkspaceTrends",
]
