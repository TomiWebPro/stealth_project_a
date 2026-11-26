"""Authoritative workspace activity half-year profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which half of the year is each domain most active" — a coarse complement to
the quarter, year, weekday, month and ISO-week directories. This directory fills
that gap: a zero-filled, deterministic per-domain half-year record-count
distribution per canonical domain, reusing those calendar derivations directly
(no second index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace calendar directories so a client can reuse its filter chips.
``WorkspaceHalfYear`` is the single 1..2 half-year vocabulary (``h1``..``h2``,
stable string keys so the wire vocabulary is identical on both sides): months
1-6 (January to June) land in ``h1`` and months 7-12 (July to December) in
``h2``. Every bucket is emitted in declaration order; the two whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceHalfYears.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceHalfYear = Literal["h1", "h2"]


class WorkspaceHalfYearCount(ContractModel):
    """Record count for one half-year within a domain's history window."""

    half: WorkspaceHalfYear
    count: int = Field(ge=0)


class WorkspaceHalfYearEntry(ContractModel):
    """Half-year profile of one canonical domain, from its own calendar."""

    domain: WorkspaceDomain
    by_half: list[WorkspaceHalfYearCount] = Field(default_factory=list)
    peak_half: WorkspaceHalfYear | None = None
    active_halves: int = Field(ge=0)


class WorkspaceHalfYears(ContractModel):
    """Zero-filled per-domain half-year directory with whole-scope values."""

    halves: list[WorkspaceHalfYearEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_half: WorkspaceHalfYear | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceHalfYear",
    "WorkspaceHalfYearCount",
    "WorkspaceHalfYearEntry",
    "WorkspaceHalfYears",
]
