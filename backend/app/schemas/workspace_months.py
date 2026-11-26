"""Authoritative workspace activity month-profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which month of the year is each domain most active". This directory fills that
gap: a zero-filled, deterministic per-month record-count distribution per
canonical domain, reusing those calendar derivations directly (no second index
to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed, peak, trend, streak and weekday
directories so a client can reuse its filter chips. ``WorkspaceMonth`` is the
single January-first month vocabulary. Every bucket is emitted in declaration
order; the two whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonths.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceMonth = Literal[
    "jan", "feb", "mar", "apr", "may", "jun",
    "jul", "aug", "sep", "oct", "nov", "dec",
]


class WorkspaceMonthCount(ContractModel):
    """Record count for one month within a domain's history window."""

    month: WorkspaceMonth
    count: int = Field(ge=0)


class WorkspaceMonthEntry(ContractModel):
    """Month profile of one canonical domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    by_month: list[WorkspaceMonthCount] = Field(default_factory=list)
    peak_month: WorkspaceMonth | None = None
    active_months: int = Field(ge=0)


class WorkspaceMonths(ContractModel):
    """Zero-filled per-domain month directory with whole-scope values."""

    months: list[WorkspaceMonthEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_month: WorkspaceMonth | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonth",
    "WorkspaceMonthCount",
    "WorkspaceMonthEntry",
    "WorkspaceMonths",
]
