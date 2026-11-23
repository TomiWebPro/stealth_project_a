"""Authoritative workspace project-board contracts.

``GET /projects/overview`` gives a workspace-wide portfolio aggregate and a few
newest projects, while ``GET /projects/{id}/overview`` gives one project's counts
and ``GET /workspace/health`` gives readiness. A management table needs the
per-project view of *every* project in one bounded page; requesting those views
one by one would be an N+1 round-trip risk and could read them at different
times. This snapshot fills that gap: one filterable, newest-first page of
per-project rows, each reusing the canonical project-overview and health
derivations so the board cannot drift from the single-project endpoints.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. Soft-deleted assets are excluded from each row's counts (matching the
single-project overview). ``total`` and the zero-filled ``by_lifecycle``
breakdown describe the whole filtered scope and are never bounded by ``limit``;
only ``projects`` is a bounded page.

Mirrors ``frontend/src/types/workspaceProjects.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .project_overview import ProjectOverviewCounts
from .project_stats import ProjectLifecycle, ProjectLifecycleCount


class WorkspaceProjectRow(ContractModel):
    """One project in the workspace board, derived from the authoritative stores."""

    project_id: UUID
    project_name: NonEmptyStr
    lifecycle: ProjectLifecycle
    created_at: Timestamp
    counts: ProjectOverviewCounts
    ready: bool
    issues: list[str] = Field(default_factory=list)


class WorkspaceProjectBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-project snapshots.

    ``total`` and ``by_lifecycle`` describe the whole filtered scope (after the
    optional ``status`` filter) and agree with the single-project endpoints;
    only ``projects`` is narrowed by ``limit``. ``by_lifecycle`` is zero-filled
    over the canonical ``active``/``archived`` states.
    """

    projects: list[WorkspaceProjectRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_lifecycle: list[ProjectLifecycleCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceProjectBoard", "WorkspaceProjectRow"]
