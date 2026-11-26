"""Authoritative workspace activity week-of-month profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which part of the month is each domain most active" — a within-month complement
to the weekday, month, month-day and ISO-week directories. This directory fills
that gap: a zero-filled, deterministic per-week-of-month record-count
distribution per canonical domain, reusing those calendar derivations directly
(no second index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace calendar directories so a client can reuse its filter chips.
``WorkspaceMonthWeek`` is the single 1..5 week-of-month vocabulary (``wk1``..
``wk5``, stable string keys so the wire vocabulary is identical on both sides):
days 1-7 land in ``wk1``, 8-14 in ``wk2``, 15-21 in ``wk3``, 22-28 in ``wk4`` and
29-31 in ``wk5`` (short or non-leap Februaries simply have an empty ``wk5``).
Every bucket is emitted in declaration order; the two whole-scope values describe
the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceMonthWeeks.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceMonthWeek = Literal["wk1", "wk2", "wk3", "wk4", "wk5"]


class WorkspaceMonthWeekCount(ContractModel):
    """Record count for one week-of-month within a domain's history window."""

    week: WorkspaceMonthWeek
    count: int = Field(ge=0)


class WorkspaceMonthWeekEntry(ContractModel):
    """Week-of-month profile of one canonical domain, from its own calendar."""

    domain: WorkspaceDomain
    by_week: list[WorkspaceMonthWeekCount] = Field(default_factory=list)
    peak_week: WorkspaceMonthWeek | None = None
    active_weeks: int = Field(ge=0)


class WorkspaceMonthWeeks(ContractModel):
    """Zero-filled per-domain week-of-month directory with whole-scope values."""

    weeks: list[WorkspaceMonthWeekEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week: WorkspaceMonthWeek | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceMonthWeek",
    "WorkspaceMonthWeekCount",
    "WorkspaceMonthWeekEntry",
    "WorkspaceMonthWeeks",
]
