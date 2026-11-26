"""Authoritative workspace activity day-of-month profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which day of the month is each domain most active" — useful for spotting
monthly billing/delivery cycles. This directory fills that gap: a zero-filled,
deterministic per-day-of-month record-count distribution per canonical domain,
reusing those calendar derivations directly (no second index to drift; removing
the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed, peak, trend, streak, weekday,
month, quarter and year directories so a client can reuse its filter chips.
``WorkspaceMonthDay`` is the single 1..31 day-of-month vocabulary (``d01``..
``d31``, stable string keys so the wire vocabulary is identical on both sides).
Every bucket is emitted in declaration order; the two whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthDays.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceMonthDay = Literal[
    "d01", "d02", "d03", "d04", "d05", "d06", "d07", "d08", "d09", "d10",
    "d11", "d12", "d13", "d14", "d15", "d16", "d17", "d18", "d19", "d20",
    "d21", "d22", "d23", "d24", "d25", "d26", "d27", "d28", "d29", "d30",
    "d31",
]


class WorkspaceMonthDayCount(ContractModel):
    """Record count for one day of the month within a domain's history window."""

    day: WorkspaceMonthDay
    count: int = Field(ge=0)


class WorkspaceMonthDayEntry(ContractModel):
    """Day-of-month profile of one canonical domain, from its own calendar."""

    domain: WorkspaceDomain
    by_day: list[WorkspaceMonthDayCount] = Field(default_factory=list)
    peak_day: WorkspaceMonthDay | None = None
    active_days: int = Field(ge=0)


class WorkspaceMonthDays(ContractModel):
    """Zero-filled per-domain day-of-month directory with whole-scope values."""

    days: list[WorkspaceMonthDayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day: WorkspaceMonthDay | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthDay",
    "WorkspaceMonthDayCount",
    "WorkspaceMonthDayEntry",
    "WorkspaceMonthDays",
]
