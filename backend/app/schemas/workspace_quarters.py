"""Authoritative workspace activity quarter-profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which quarter of the year is each domain most active". This directory fills that
gap: a zero-filled, deterministic per-quarter record-count distribution per
canonical domain, reusing those calendar derivations directly (no second index
to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed, peak, trend, streak, weekday,
month and quarter directories so a client can reuse its filter chips.
``WorkspaceQuarter`` is the single Q1..Q4 vocabulary (calendar quarters, not
fiscal ones). Every bucket is emitted in declaration order; the two whole-scope
values describe the whole filtered scope and are never bounded by the domain
filter.

Mirrors ``frontend/src/types/workspaceQuarters.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceQuarter = Literal["q1", "q2", "q3", "q4"]


class WorkspaceQuarterCount(ContractModel):
    """Record count for one quarter within a domain's history window."""

    quarter: WorkspaceQuarter
    count: int = Field(ge=0)


class WorkspaceQuarterEntry(ContractModel):
    """Quarter profile of one canonical domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    by_quarter: list[WorkspaceQuarterCount] = Field(default_factory=list)
    peak_quarter: WorkspaceQuarter | None = None
    active_quarters: int = Field(ge=0)


class WorkspaceQuarters(ContractModel):
    """Zero-filled per-domain quarter directory with whole-scope values."""

    quarters: list[WorkspaceQuarterEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_quarter: WorkspaceQuarter | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceQuarter",
    "WorkspaceQuarterCount",
    "WorkspaceQuarterEntry",
    "WorkspaceQuarters",
]
