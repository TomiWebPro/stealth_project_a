"""Authoritative user-domain overview contracts.

The community/accounts UX needs one compact snapshot describing the whole user
community: the account/avatar/membership totals ``GET /users/stats`` computes,
the same zero-filled role/per-organization membership breakdowns, and a few
newest accounts from ``GET /users/feed``. Requesting those separately means two
round trips and a chance of reading them at different times; deriving the
combined view on the backend — where users, organizations and memberships are
authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the authoritative auth store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts, breakdowns and recency always describe the whole filtered
scope and are never bounded by ``recent_limit``; only ``recent_users`` is a
bounded newest-first page. ``newest_user_at`` is ``None`` when there are no
accounts. An optional ``org_id`` narrows the membership breakdowns and joined
membership counts identically in both source views (user identity totals stay
global, matching ``GET /users/stats?org_id=`` and ``GET /users/feed?org_id=``).

Mirrored in ``frontend/src/types/userDomainOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .organization_stats import OrganizationMemberCount, RoleMemberCount
from .user_feed import UserFeedItem


class UserDomainOverviewCounts(ContractModel):
    """Whole-scope community totals derived from the authoritative auth store."""

    total_users: int = Field(ge=0)
    with_avatar: int = Field(ge=0)
    total_memberships: int = Field(ge=0)
    average_memberships_per_user: float = Field(ge=0.0, default=0.0)


class UserDomainOverview(ContractModel):
    """A user-domain dashboard snapshot from the authoritative auth store.

    ``counts``, ``by_role``, ``by_organization`` and ``newest_user_at`` describe
    the whole filtered scope and agree with ``GET /users/stats``;
    ``recent_users`` is a bounded newest-first page from ``GET /users/feed``.
    """

    counts: UserDomainOverviewCounts
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    by_organization: list[OrganizationMemberCount] = Field(default_factory=list)
    recent_users: list[UserFeedItem] = Field(default_factory=list)
    newest_user_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "UserDomainOverview",
    "UserDomainOverviewCounts",
]
