"""Authoritative user/community statistics contracts.

``GET /users/{id}/overview`` profiles one user and ``GET /orgs/stats`` reports
membership metrics per organization, but neither reports the shape of the whole
user community: how many accounts exist, how many carry avatars, and how
memberships are distributed across roles and organizations. This snapshot fills
that gap.

Everything is computed fresh from the authoritative auth store on every call:
there is no second index to drift and removing the router leaves no collection
behind. ``by_role`` is zero-filled over every canonical member role and
``by_organization`` is sorted by descending member count then organization id,
reusing the canonical contracts from ``organization_stats`` so the two views
cannot disagree. An optional ``org_id`` narrows the membership breakdowns to one
organization (matching ``GET /orgs/stats?org_id=``); user identity metrics stay
global and are never scoped.

Mirrored in ``frontend/src/types/userStats.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .organization_stats import OrganizationMemberCount, RoleMemberCount


class UserStats(ContractModel):
    """Workspace/community metrics derived from the authoritative auth store.

    ``total_users`` and ``with_avatar`` count registered accounts globally; the
    latter is a subset of the former. ``total_memberships`` counts valid
    membership documents (orphans/malformed records excluded) and equals both
    the sum of ``by_role`` and the sum of ``by_organization``. With an ``org_id``
    scope those membership breakdowns describe only that organization, while the
    user totals stay global. ``average_memberships_per_user`` divides
    ``total_memberships`` by ``total_users`` (3 decimals, ``0.0`` with no users).
    ``newest_user_at`` is the newest account's ``created_at`` (``None`` when
    there are no users).
    """

    total_users: int = Field(ge=0)
    with_avatar: int = Field(ge=0)
    total_memberships: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    by_organization: list[OrganizationMemberCount] = Field(default_factory=list)
    average_memberships_per_user: float = Field(ge=0.0, default=0.0)
    newest_user_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["UserStats"]
