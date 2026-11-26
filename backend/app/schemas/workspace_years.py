"""Authoritative workspace activity year-profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which year is each domain most active". This directory fills that gap: a
zero-filled, deterministic per-year record-count distribution per canonical
domain, reusing those calendar derivations directly (no second index to drift;
removing the router leaves no collection behind).

Years are expressed as four stable relative buckets: ``y0`` is the calendar year
of the response's ``generated_at`` anchor, ``y1`` the year before it, and so on.
The history ``window`` caps the range at 1095 days, which can span at most four
calendar years, so the four buckets are always sufficient and the vocabulary
stays a fixed literal set shared by both wire sides. ``WorkspaceYear`` is the
single y0..y3 vocabulary; ``WorkspaceDomain`` is the canonical domain vocabulary
shared with the other workspace directories so a client can reuse its filter
chips. Every bucket is emitted in declaration order; the two whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceYears.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceYear = Literal["y0", "y1", "y2", "y3"]


class WorkspaceYearCount(ContractModel):
    """Record count for one relative year within a domain's history window."""

    year: WorkspaceYear
    count: int = Field(ge=0)


class WorkspaceYearEntry(ContractModel):
    """Year profile of one canonical domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    by_year: list[WorkspaceYearCount] = Field(default_factory=list)
    peak_year: WorkspaceYear | None = None
    active_years: int = Field(ge=0)


class WorkspaceYears(ContractModel):
    """Zero-filled per-domain year directory with whole-scope values."""

    years: list[WorkspaceYearEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_year: WorkspaceYear | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceYear",
    "WorkspaceYearCount",
    "WorkspaceYearEntry",
    "WorkspaceYears",
]
