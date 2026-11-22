"""Authoritative project-domain overview contracts.

The project browser needs one compact snapshot for a "portfolio" dashboard card:
whole-scope project/lifecycle/cross-domain totals, the same zero-filled lifecycle
breakdown ``GET /projects/stats`` computes, and a few newest projects from
``GET /projects/feed``. Requesting those separately would mean two round trips
and a chance of reading them at different times; deriving the combined view on
the backend — where projects are authoritative — keeps every client reading the
same numbers.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to drift and removing the router leaves no collection behind.
The counts, breakdown and recency describe the whole filtered scope and are never
bounded by ``recent_limit``; only ``recent_projects`` is a bounded newest-first
page. ``newest_project_at`` is ``None`` when the scope holds no projects. An
optional ``org_id`` narrows the entire snapshot to one organization, matching
``GET /projects?org_id=`` (an unknown-but-valid org yields a zero-filled snapshot).

Mirrored in ``frontend/src/types/projectDomainOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .project_feed import ProjectFeedItem
from .project_stats import ProjectLifecycleCount


class ProjectDomainOverviewCounts(ContractModel):
    """Whole-scope portfolio totals derived from the authoritative stores."""

    total: int = Field(ge=0)
    active: int = Field(ge=0)
    archived: int = Field(ge=0)
    total_assets: int = Field(ge=0)
    total_conversations: int = Field(ge=0)
    total_jobs: int = Field(ge=0)
    average_assets_per_project: float = Field(ge=0.0, default=0.0)
    average_jobs_per_project: float = Field(ge=0.0, default=0.0)


class ProjectDomainOverview(ContractModel):
    """A project-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_lifecycle`` and ``newest_project_at`` describe the whole
    filtered scope and agree with ``GET /projects/stats``; ``recent_projects`` is
    a bounded newest-first page from ``GET /projects/feed``.
    """

    counts: ProjectDomainOverviewCounts
    by_lifecycle: list[ProjectLifecycleCount] = Field(default_factory=list)
    recent_projects: list[ProjectFeedItem] = Field(default_factory=list)
    newest_project_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "ProjectDomainOverview",
    "ProjectDomainOverviewCounts",
]
