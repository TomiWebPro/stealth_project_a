"""Authoritative workspace domain-directory contracts.

The workspace exposes a board and several cross-domain rollups (health, overview,
calendar, stats, timeline), but a command-center client still needs one request
that tells it how large each canonical domain is and how recently it has been
active. This directory fills that gap: one request for a zero-filled, deterministic
``records`` (from ``/{domain}/stats``) and ``active_days`` (from
``/{domain}/calendar``) per canonical domain, reusing those derivations directly
(no second index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with the
workspace calendar and stats rollups so a client can reuse its filter chips. Every
bucket is emitted in declaration order; the three totals describe the whole
filtered scope and are never bounded.

Mirrors ``frontend/src/types/workspaceDomains.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp

WorkspaceDomain = Literal[
    "activity",
    "asset",
    "collaboration",
    "comment",
    "conversation",
    "event",
    "extension",
    "job",
    "lineage",
    "membership",
    "message",
    "orchestration",
    "organization",
    "pipeline",
    "project",
    "publish",
    "retry",
    "search",
    "tag",
    "timeline",
    "upload",
    "user",
    "version",
]


class WorkspaceDomainEntry(ContractModel):
    """Size and activity of one canonical domain, from its own derivations."""

    domain: WorkspaceDomain
    records: int = Field(ge=0)
    active_days: int = Field(ge=0)


class WorkspaceDomains(ContractModel):
    """Zero-filled per-domain directory with whole-scope totals."""

    domains: list[WorkspaceDomainEntry] = Field(default_factory=list)
    total_domains: int = Field(ge=0)
    total_records: int = Field(ge=0)
    total_active_days: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "WorkspaceDomain",
    "WorkspaceDomainEntry",
    "WorkspaceDomains",
]
