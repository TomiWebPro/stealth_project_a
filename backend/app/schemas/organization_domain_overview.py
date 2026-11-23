"""Authoritative organization-domain overview contracts.

The Workspaces screen needs one compact snapshot for an "organizations"
dashboard card: whole-scope membership totals, the same role/per-organization
breakdowns ``GET /orgs/stats`` computes, and a few newest organizations from
``GET /orgs/feed``. Requesting those separately would mean two round trips and a
chance of reading them at different times; deriving the combined view on the
backend — where users, organizations and memberships are authoritative — keeps
every client reading the same numbers.

Everything is computed fresh from the authoritative auth store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts, breakdowns and recency describe the whole filtered scope and
are never bounded by ``recent_limit``; only ``recent_organizations`` is a bounded
newest-first page. ``newest_org_at`` is ``None`` when the scope holds no
organization. An optional ``org_id`` narrows the entire snapshot to one
organization (an unknown-but-valid id yields a zero-filled 200, matching
``GET /orgs/stats`` and ``GET /orgs/feed``).

Mirrored in ``frontend/src/types/organizationDomainOverview.ts`` — parity is
enforced by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .organization_feed import OrganizationFeedItem
from .organization_stats import OrganizationMemberCount, RoleMemberCount


class OrganizationDomainOverviewCounts(ContractModel):
    """Whole-scope membership totals derived from the authoritative auth store."""

    total_organizations: int = Field(ge=0)
    total_members: int = Field(ge=0)
    total_users: int = Field(ge=0)
    average_members_per_org: float = Field(ge=0.0)


class OrganizationDomainOverview(ContractModel):
    """An organization-domain dashboard snapshot from the authoritative store.

    ``counts``, ``by_role``, ``by_organization`` and ``newest_org_at`` describe the
    whole filtered scope and agree with ``GET /orgs/stats``;
    ``recent_organizations`` is a bounded newest-first page from ``GET /orgs/feed``.
    """

    counts: OrganizationDomainOverviewCounts
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    by_organization: list[OrganizationMemberCount] = Field(default_factory=list)
    recent_organizations: list[OrganizationFeedItem] = Field(default_factory=list)
    newest_org_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "OrganizationDomainOverview",
    "OrganizationDomainOverviewCounts",
]
