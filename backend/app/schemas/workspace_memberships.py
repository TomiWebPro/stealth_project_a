"""Authoritative workspace membership-board contracts.

``GET /memberships/feed`` gives a newest-first page of organization memberships,
``GET /orgs/{org}/members/{user}/overview`` profiles a single one, and
``GET /memberships/stats`` gives the workspace-wide role/organization breakdowns.
A membership management table needs the per-membership view of *every* membership
in one bounded page; requesting those views one by one would be an N+1 round-trip
risk and could read them at different times. This snapshot fills that gap: one
filterable page of per-membership rows, each carrying the joined org/user identity
and the whole-scope activity counts reused from the single-membership overview so
the board cannot drift from it.

Everything is computed fresh from the authoritative auth/project/conversation/
comment/presence stores on every call: there is no second index to maintain and
removing the router leaves no collection behind. Rows follow the canonical
``/memberships/feed`` descending ``(joined_at, org_id, user_id)`` order and
``total`` counts every membership in the filtered scope before the bounded
``limit`` page. The zero-filled ``by_role``/``by_organization`` breakdowns reuse
the canonical ``RoleMemberCount``/``OrganizationMemberCount`` wire shapes
``/memberships/stats`` uses, so they agree with that snapshot for the same
optional ``org_id``/``role`` scope. Orphan memberships (whose org or user no
longer exists) still appear with a stable fallback identity and zero counts,
matching the feed's behaviour.

Mirrors ``frontend/src/types/workspaceMemberships.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .auth import MemberRole
from .common import ContractModel, Email, NonEmptyStr, Timestamp
from .membership_overview import MembershipOverviewCounts
from .organization_stats import OrganizationMemberCount, RoleMemberCount


class WorkspaceMembershipRow(ContractModel):
    """One org membership in the workspace board, derived authoritatively."""

    org_id: UUID
    org_name: NonEmptyStr
    org_slug: str
    user_id: UUID
    email: Email
    display_name: NonEmptyStr
    avatar_url: str | None = None
    role: MemberRole
    joined_at: Timestamp
    counts: MembershipOverviewCounts


class WorkspaceMembershipBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-membership snapshots.

    ``total`` counts every membership in the filtered scope before paging. The
    zero-filled ``by_role``/``by_organization`` breakdowns describe the whole
    scoped membership set (matching ``/memberships/stats``); the optional
    ``org_id``/``role`` filters narrow rows, total and breakdowns together. Only
    ``memberships`` is bounded by ``limit``.
    """

    memberships: list[WorkspaceMembershipRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    by_organization: list[OrganizationMemberCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceMembershipBoard", "WorkspaceMembershipRow"]
