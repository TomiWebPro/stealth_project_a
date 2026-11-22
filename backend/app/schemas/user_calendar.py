"""Authoritative user/account calendar contracts.

``GET /users/calendar`` buckets the same authoritative account projection
``GET /users/feed`` reads by the UTC calendar day of each user's ``created_at``,
so the feed, the community-stats snapshot and this daily view cannot drift: there
is no second index to maintain and removing the router leaves no collection
behind. It complements the newest-first account feed and the aggregate snapshot
with the day-grid shape a registration-activity heatmap needs.

Each active day carries a zero-filled avatar-coverage breakdown over the canonical
``UserAvatar`` values (``with_avatar`` / ``without_avatar``), reusing the same
avatar signal ``GET /users/stats`` aggregates. Every account belongs to exactly
one bucket, so each day's buckets sum to that day's account count. Only days with
accounts are emitted (a client maps them onto a calendar grid where absent days
have zero activity), ordered newest-first by ISO date for deterministic
cross-backend paging. ``total``/``total_users`` and ``by_avatar`` describe the
whole scope before the ``limit`` page.

Mirrored in ``frontend/src/types/userCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp

UserAvatar = Literal["with_avatar", "without_avatar"]


class UserAvatarCount(ContractModel):
    """Number of accounts created in one avatar-coverage bucket."""

    avatar: UserAvatar
    users: int = Field(ge=0)


class UserCalendarDay(ContractModel):
    """Accounts created on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_avatar: list[UserAvatarCount] = Field(default_factory=list)


class UserCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope account totals.

    ``total`` is the number of distinct active days, ``total_users`` the number of
    accounts and ``total_memberships`` the in-scope membership total, all before
    the ``limit`` page. ``by_avatar`` is a zero-filled breakdown over the whole
    scope and is never bounded by the page. Account identity metrics stay global
    under an ``org_id`` scope while ``total_memberships`` narrows to that org,
    matching ``GET /users/stats?org_id=``. ``newest_user_at`` is ``None`` when the
    store holds no accounts.
    """

    days: list[UserCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_users: int = Field(ge=0)
    total_memberships: int = Field(ge=0)
    with_avatar: int = Field(ge=0)
    by_avatar: list[UserAvatarCount] = Field(default_factory=list)
    newest_user_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "UserAvatar",
    "UserAvatarCount",
    "UserCalendar",
    "UserCalendarDay",
]
