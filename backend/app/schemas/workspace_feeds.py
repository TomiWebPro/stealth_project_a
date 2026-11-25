"""Authoritative workspace feed-directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` stream and
``GET /{domain}/calendar`` heatmap, but a command-center client still needs one
request that tells it how large each canonical feed is and how recently it was
active. This directory fills that gap: one request for a zero-filled, deterministic
``total`` (from ``/{domain}/feed``) and ``newest_day`` (from ``/{domain}/calendar``)
per canonical domain, reusing those derivations directly (no second index to drift;
removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with the
workspace calendar, stats rollup and domain directory so a client can reuse its
filter chips. Every bucket is emitted in declaration order; the two whole-scope
values describe the whole filtered scope and are never bounded.

Mirrors ``frontend/src/types/workspaceFeeds.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain


class WorkspaceFeedEntry(ContractModel):
    """Feed size and recency of one canonical domain, from its own derivations."""

    domain: WorkspaceDomain
    total: int = Field(ge=0)
    newest_day: str | None = None


class WorkspaceFeeds(ContractModel):
    """Zero-filled per-domain feed directory with whole-scope values."""

    feeds: list[WorkspaceFeedEntry] = Field(default_factory=list)
    total_items: int = Field(ge=0)
    latest_day: str | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceFeedEntry",
    "WorkspaceFeeds",
]
