"""Authoritative workspace activity-streak directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"how consistently has each domain been active". This directory fills that gap:
a current/longest active-day streak and active-day count per canonical domain,
reusing those calendar derivations directly (no second index to drift; removing
the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats, domain, feed, peak and trend directories so a
client can reuse its filter chips. ``WorkspaceStreakTone`` is the single tone
vocabulary derived from the current streak. Every bucket is emitted in
declaration order; the two whole-scope values describe the whole filtered scope
and are never bounded.

Mirrors ``frontend/src/types/workspaceStreaks.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceStreakTone = Literal["inactive", "emerging", "consistent", "strong"]


class WorkspaceStreakEntry(ContractModel):
    """Active-day streak of one domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    current_streak: int = Field(ge=0)
    longest_streak: int = Field(ge=0)
    active_days: int = Field(ge=0)
    tone: WorkspaceStreakTone


class WorkspaceStreaks(ContractModel):
    """Zero-filled per-domain streak directory with whole-scope values."""

    streaks: list[WorkspaceStreakEntry] = Field(default_factory=list)
    active_domains: int = Field(ge=0)
    longest_streak: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "WorkspaceStreakTone",
    "WorkspaceStreakEntry",
    "WorkspaceStreaks",
]
