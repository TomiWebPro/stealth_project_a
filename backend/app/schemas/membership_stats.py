"""Authoritative workspace membership statistics contracts.

``GET /memberships/feed`` projects every membership and
``GET /orgs/{org}/members/{user}/overview`` profiles a single one, but neither
reports the overall shape of the workspace's membership graph: how many
memberships exist, how many organizations/users they span, how roles are
distributed and how recently someone joined. This snapshot fills that gap.

Everything is computed fresh from the authoritative auth store on every call
(the same ``MEMBERS``/``ORGANIZATIONS`` collections the feed and
``AuthRepository.list_members`` read): there is no second index to drift and
removing the router leaves no collection behind. ``by_role`` is zero-filled over
the canonical member-role order and ``by_organization`` is sorted by descending
member count then organization id, reusing the canonical contracts from
``organization_stats`` so the two views cannot disagree. Optional ``org_id`` and
``role`` scopes narrow the same derivation; a malformed id/role uses the shared
422 envelope at the router.

Mirrored in ``frontend/src/types/membershipStats.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .organization_stats import OrganizationMemberCount, RoleMemberCount


class MembershipStats(ContractModel):
    """Workspace-wide membership metrics derived from the authoritative auth store.

    ``total_memberships`` counts valid membership documents (orphan/malformed
    records excluded) and equals both the sum of ``by_role`` and the sum of
    ``by_organization``. ``total_organizations`` counts the organizations in
    scope, matching ``GET /orgs/stats``. ``total_users`` is the number of
    distinct users holding an in-scope membership;
    ``average_memberships_per_user`` is ``total_memberships / total_users``
    (3 decimals, ``0.0`` when there are no such users). ``newest_membership_at``
    is the newest ``joined_at`` in scope (``None`` with no memberships).
    """

    total_memberships: int = Field(ge=0)
    total_organizations: int = Field(ge=0)
    total_users: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    by_organization: list[OrganizationMemberCount] = Field(default_factory=list)
    average_memberships_per_user: float = Field(ge=0.0, default=0.0)
    newest_membership_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["MembershipStats"]
