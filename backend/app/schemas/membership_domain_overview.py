"""Authoritative membership-domain overview contracts.

The Workspaces screen needs one compact snapshot for a "memberships" dashboard
card: whole-scope membership totals, the same role/per-organization breakdowns
``GET /memberships/stats`` computes and a bounded newest-first page from
``GET /memberships/feed``. Requesting those separately would mean two round trips
and a chance of reading them at different times; deriving the combined view on
the backend — where users, organizations and memberships are authoritative — keeps
every client reading the same numbers.

Everything is computed fresh from the authoritative auth store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts, breakdowns and recency describe the whole filtered scope and
are never bounded by ``recent_limit``; only ``recent_memberships`` is a bounded
page. ``newest_membership_at`` is ``None`` when the scope holds no membership.
Optional ``org_id``/``role`` scopes narrow the entire snapshot identically to the
stats and feed derivations (an unknown-but-valid org yields a zero-filled 200;
a malformed id/invalid role uses the shared 422 envelope).

Mirrored in ``frontend/src/types/membershipDomainOverview.ts`` — parity is
enforced by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .membership_feed import MembershipFeedItem
from .organization_stats import OrganizationMemberCount, RoleMemberCount


class MembershipDomainOverviewCounts(ContractModel):
    """Whole-scope membership totals derived from the authoritative auth store."""

    total_memberships: int = Field(ge=0)
    total_organizations: int = Field(ge=0)
    total_users: int = Field(ge=0)
    average_memberships_per_user: float = Field(ge=0.0)


class MembershipDomainOverview(ContractModel):
    """A membership dashboard snapshot from the authoritative store.

    ``counts``, ``by_role``, ``by_organization`` and ``newest_membership_at``
    describe the whole filtered scope and agree with ``GET /memberships/stats``;
    ``recent_memberships`` is a bounded newest-first page from ``GET /memberships/feed``.
    """

    counts: MembershipDomainOverviewCounts
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    by_organization: list[OrganizationMemberCount] = Field(default_factory=list)
    recent_memberships: list[MembershipFeedItem] = Field(default_factory=list)
    newest_membership_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "MembershipDomainOverview",
    "MembershipDomainOverviewCounts",
]
