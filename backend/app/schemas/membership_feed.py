"""Authoritative membership feed contracts.

``GET /memberships/feed`` is a newest-first, workspace-wide view of organization
memberships derived fresh from the authoritative ``MEMBERS`` collection — the
same store ``AuthRepository`` writes and ``GET /orgs/{id}/members`` lists — so
there is no second index and no cached feed to drift. It complements
``GET /orgs/stats`` (an aggregate snapshot), ``GET /orgs/feed`` (the organization
list) and ``GET /orgs/{id}/members/{user_id}/overview`` (a single membership) by
projecting every membership with its joined organization identity.

Ordering is by descending ``(joined_at, org_id, user_id)`` so the newest membership
comes first and ties are broken deterministically across the in-memory and SQLite
adapters. ``MembershipFeed`` carries a whole-scope ``total`` counted before the
``limit`` page is applied, so a browser can show both the feed depth and a bounded
page in a single call. An optional ``org_id`` narrows to one organization (an
unknown-but-valid org yields an empty page) and ``role`` filters by canonical
membership role; a malformed id, invalid role or out-of-range ``limit`` uses the
shared 422 envelope at the router.

Mirrored in ``frontend/src/types/membershipFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .auth import MemberRole
from .common import ContractModel, Email, NonEmptyStr, Timestamp


class MembershipFeedItem(ContractModel):
    """One org membership projected from the authoritative stores."""

    org_id: UUID
    org_name: NonEmptyStr
    org_slug: str
    user_id: UUID
    email: Email
    display_name: NonEmptyStr
    avatar_url: str | None = None
    role: MemberRole
    joined_at: Timestamp


class MembershipFeed(ContractModel):
    """A bounded, newest-first page of memberships with a whole-scope total.

    ``total`` counts every membership in scope before paging. ``items`` holds at
    most ``limit`` entries in descending ``(joined_at, org_id, user_id)`` order.
    """

    items: list[MembershipFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "MembershipFeed",
    "MembershipFeedItem",
]
