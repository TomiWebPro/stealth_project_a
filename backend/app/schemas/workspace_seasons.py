"""Authoritative workspace activity season-profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"which season is each domain most active" — a coarse, seasonality-focused
complement to the quarter, month and half-year directories. This directory fills
that gap: a zero-filled, deterministic per-season record-count distribution per
canonical domain, reusing those calendar derivations directly (no second index
to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace calendar directories so a client can reuse its filter chips.
``WorkspaceSeason`` is the single spring/summer/autumn/winter vocabulary using
meteorological (whole-month) boundaries — spring is March-May, summer June-August,
autumn September-November and winter December-February. These boundaries are
deliberately distinct from calendar quarters (Q1..Q4) so the two directories
answer genuinely different questions. Every bucket is emitted in declaration
order; the two whole-scope values describe the whole filtered scope and are never
bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceSeasons.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceSeason = Literal["spring", "summer", "autumn", "winter"]


class WorkspaceSeasonCount(ContractModel):
    """Record count for one season within a domain's history window."""

    season: WorkspaceSeason
    count: int = Field(ge=0)


class WorkspaceSeasonEntry(ContractModel):
    """Season profile of one canonical domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    by_season: list[WorkspaceSeasonCount] = Field(default_factory=list)
    peak_season: WorkspaceSeason | None = None
    active_seasons: int = Field(ge=0)


class WorkspaceSeasons(ContractModel):
    """Zero-filled per-domain season directory with whole-scope values."""

    seasons: list[WorkspaceSeasonEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_season: WorkspaceSeason | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceSeason",
    "WorkspaceSeasonCount",
    "WorkspaceSeasonEntry",
    "WorkspaceSeasons",
]
