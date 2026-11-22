"""Authoritative user/account calendar repository.

The calendar buckets the same account projection as
``UserFeedRepository.feed`` by the UTC calendar day of each user's ``created_at``,
so the feed, the community-stats snapshot and this daily view cannot drift:
there is no second index to maintain and removing the router leaves no collection
behind.

Each active day carries a zero-filled avatar-coverage breakdown over the canonical
``UserAvatar`` values. Every account belongs to exactly one bucket, so the buckets
of a day sum to that day's account count and the whole-scope ``by_avatar`` sums to
``total_users``. ``org_id`` narrows only the joined membership counts (mirroring
the feed and stats repositories) so account identity metrics stay global while
``total_memberships`` scopes to that organization. Only days with accounts are
emitted, ordered newest-first by ISO date for deterministic cross-backend paging.
``total``/``total_users`` and ``by_avatar`` describe the whole scope before the
``limit`` page.

Mirrors ``frontend/src/types/userCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.user_calendar import (
    UserAvatar,
    UserAvatarCount,
    UserCalendar,
    UserCalendarDay,
)
from .base import BaseRepository
from .user_feed import UserFeedRepository
from .user_stats import UserStatsRepository

_AVATARS = ("with_avatar", "without_avatar")
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived account.
_ALL_USERS = 10**9


class UserCalendarRepository(BaseRepository):
    def __init__(
        self, feed: UserFeedRepository, stats: UserStatsRepository, clock=utcnow
    ) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed
        self.stats = stats

    def calendar(self, *, org_id: UUID | None = None, limit: int = 30) -> UserCalendar:
        """Build a fresh newest-first page of daily account buckets."""
        # feed() derives every account from the authoritative USERS collection
        # with org-scoped membership counts joined, so reusing it keeps the
        # calendar in agreement with the feed and the stats snapshot.
        feed = self.feed.feed(org_id=org_id, limit=_ALL_USERS)
        items = feed.items
        # The membership total comes from the same derivation as /users/stats so
        # the two views cannot drift (the feed's per-account counts drop members
        # whose user id is absent from the account store; the stats view does not).
        total_memberships = self.stats.stats(org_id=org_id).total_memberships

        def bucket(has_avatar: bool) -> UserAvatar:
            return "with_avatar" if has_avatar else "without_avatar"

        overall: Counter[str] = Counter(bucket(bool(item.avatar_url)) for item in items)
        by_avatar = [
            UserAvatarCount(avatar=avatar, users=overall.get(avatar, 0))
            for avatar in _AVATARS
        ]

        # Group accounts by the UTC calendar day they were created (ISO dates
        # sort chronologically).
        grouped: dict[str, list[bool]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(bool(item.avatar_url))

        days: list[UserCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_avatars = Counter(bucket(has_avatar) for has_avatar in grouped[day])
            days.append(
                UserCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_avatar=[
                        UserAvatarCount(
                            avatar=avatar, users=day_avatars.get(avatar, 0)
                        )
                        for avatar in _AVATARS
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.created_at, str(item.user_id)),
            default=None,
        )

        return UserCalendar(
            days=days[:limit],
            total=len(days),
            total_users=feed.total,
            total_memberships=total_memberships,
            with_avatar=overall.get("with_avatar", 0),
            by_avatar=by_avatar,
            newest_user_at=newest.created_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["UserCalendarRepository"]
