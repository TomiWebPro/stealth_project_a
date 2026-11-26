"""Authoritative workspace activity ISO week-of-year profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which week of the year is each domain most active" — a seasonality complement
to the weekday, month-day and year-day directories. This directory fills that
gap: a zero-filled, deterministic per-ISO-week record-count distribution per
canonical domain, reusing those calendar derivations directly (no second index
to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed, peak, trend, streak, weekday,
month, quarter, year, month-day and year-day directories so a client can reuse
its filter chips. ``WorkspaceWeek`` is the single 1..53 ISO week vocabulary
(``w01``..``w53``, stable string keys so the wire vocabulary is identical on
both sides; ``w53`` only fills in years with 53 ISO weeks). Every bucket is
emitted in declaration order; the two whole-scope values describe the whole
filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceWeeks.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceWeek = Literal[
    "w01", "w02", "w03", "w04", "w05", "w06", "w07", "w08",
    "w09", "w10", "w11", "w12", "w13", "w14", "w15", "w16",
    "w17", "w18", "w19", "w20", "w21", "w22", "w23", "w24",
    "w25", "w26", "w27", "w28", "w29", "w30", "w31", "w32",
    "w33", "w34", "w35", "w36", "w37", "w38", "w39", "w40",
    "w41", "w42", "w43", "w44", "w45", "w46", "w47", "w48",
    "w49", "w50", "w51", "w52", "w53",
]


class WorkspaceWeekCount(ContractModel):
    """Record count for one ISO week within a domain's history window."""

    week: WorkspaceWeek
    count: int = Field(ge=0)


class WorkspaceWeekEntry(ContractModel):
    """ISO week-of-year profile of one canonical domain, from its own calendar."""

    domain: WorkspaceDomain
    by_week: list[WorkspaceWeekCount] = Field(default_factory=list)
    peak_week: WorkspaceWeek | None = None
    active_weeks: int = Field(ge=0)


class WorkspaceWeeks(ContractModel):
    """Zero-filled per-domain ISO week-of-year directory with whole-scope values."""

    weeks: list[WorkspaceWeekEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_week: WorkspaceWeek | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceWeek",
    "WorkspaceWeekCount",
    "WorkspaceWeekEntry",
    "WorkspaceWeeks",
]
