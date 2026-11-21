"""Authoritative user/account feed contracts.

``GET /users/feed`` is a newest-first, workspace-wide view of registered accounts
derived fresh from the authoritative ``USERS`` collection — the same store
``AuthRepository`` writes and ``UserStatsRepository`` aggregates — so there is no
second index and no cached feed to drift. It complements ``GET /users/stats`` (an
aggregate snapshot) and ``GET /users/{id}/overview`` (a single profile) by
projecting every account with a membership-activity count joined from the
authoritative ``MEMBERS`` store.

Ordering is by descending ``(created_at, user_id)`` so the newest account comes
first and ties are broken deterministically across the in-memory and SQLite
adapters. ``UserFeed`` carries a whole-scope ``total`` counted before the ``limit``
page is applied, so a browser can show both the feed depth and a bounded page in
a single call. An optional ``org_id`` narrows only the joined membership counts
(matching ``GET /users/stats?org_id=``); the account list and ``total`` stay
global. An invalid ``limit`` or malformed ``org_id`` uses the shared 422 envelope
at the router.

Mirrored in ``frontend/src/types/userFeed.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Email, NonEmptyStr, Timestamp


class UserFeedItem(ContractModel):
    """One registered account projected from the authoritative store."""

    user_id: UUID
    email: Email
    display_name: NonEmptyStr
    avatar_url: str | None = None
    membership_count: int = Field(ge=0)
    created_at: Timestamp


class UserFeed(ContractModel):
    """A bounded, newest-first page of accounts with a whole-scope total.

    ``total`` counts every account before paging. ``items`` holds at most
    ``limit`` entries in descending ``(created_at, user_id)`` order.
    """

    items: list[UserFeedItem] = Field(default_factory=list)
    total: int = Field(ge=0)
    generated_at: Timestamp


__all__ = [
    "UserFeed",
    "UserFeedItem",
]
