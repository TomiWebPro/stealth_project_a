"""Authoritative workspace command-center overview contracts.

``GET /dashboard`` gives entity counts and the newest jobs/assets,
``GET /workspace/health`` gives readiness, and ``GET /activity`` gives the
workspace event feed — but a client that wants the whole picture today needs
three round trips and can read them at different times. This snapshot fills
that gap: one compact, authoritative view that reuses those canonical
projections so the numbers can never drift.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. ``counts`` and ``health`` describe the whole requested scope and are
never bounded by ``recent_limit``; only ``recent_activity`` is a bounded,
newest-first page of the same events ``GET /activity`` emits. Soft-deleted
assets are excluded from the live-asset count and from the health/activity
derivations. An optional ``project_id`` narrows the whole snapshot; an unknown
project uses the shared 404 envelope and a malformed id uses the shared 422
envelope.

Mirrors ``frontend/src/types/workspaceOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .activity import ActivityEvent
from .common import ContractModel, Timestamp
from .workspace_health import WorkspaceHealth


class WorkspaceOverviewCounts(ContractModel):
    """Whole-scope entity counts derived from the authoritative stores."""

    projects: int = Field(ge=0)
    assets: int = Field(ge=0)
    conversations: int = Field(ge=0)
    jobs: int = Field(ge=0)
    comments: int = Field(ge=0)
    enabled_extensions: int = Field(ge=0)


class WorkspaceOverview(ContractModel):
    """A workspace command-center snapshot from the authoritative stores.

    ``counts`` and ``health`` describe the whole requested scope and agree with
    ``GET /dashboard`` and ``GET /workspace/health``; ``recent_activity`` is a
    bounded newest-first page from ``GET /activity``. Extension trust stays
    workspace-wide, matching ``GET /workspace/health``.
    """

    project_id: UUID | None = None
    project_name: str | None = None
    counts: WorkspaceOverviewCounts
    health: WorkspaceHealth
    recent_activity: list[ActivityEvent] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceOverview", "WorkspaceOverviewCounts"]
