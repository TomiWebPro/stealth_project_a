"""Authoritative workspace activity weekday-profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which day of the week is each domain most active". This directory fills that
gap: a zero-filled, deterministic per-weekday record-count distribution per
canonical domain, reusing those calendar derivations directly (no second index
to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed, peak, trend and streak directories
so a client can reuse its filter chips. ``WorkspaceWeekday`` is the single
Monday-first weekday vocabulary. Every bucket is emitted in declaration order;
the two whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceWeekdays.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceWeekday = Literal["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


class WorkspaceWeekdayCount(ContractModel):
    """Record count for one weekday within a domain's history window."""

    weekday: WorkspaceWeekday
    count: int = Field(ge=0)


class WorkspaceWeekdayEntry(ContractModel):
    """Weekday profile of one canonical domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    by_weekday: list[WorkspaceWeekdayCount] = Field(default_factory=list)
    peak_weekday: WorkspaceWeekday | None = None
    active_days: int = Field(ge=0)


class WorkspaceWeekdays(ContractModel):
    """Zero-filled per-domain weekday directory with whole-scope values."""

    weekdays: list[WorkspaceWeekdayEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_weekday: WorkspaceWeekday | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeekday",
    "WorkspaceWeekdayCount",
    "WorkspaceWeekdayEntry",
    "WorkspaceWeekdays",
]
