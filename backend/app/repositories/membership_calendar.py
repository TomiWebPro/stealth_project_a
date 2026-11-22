"""Authoritative organization-membership calendar repository.

The calendar buckets the same membership projection as
``MembershipFeedRepository.feed`` by the UTC calendar day of each member's
``joined_at``, so the feed, the stats snapshot and this daily view cannot drift:
there is no second index to maintain and removing the router leaves no collection
behind.

Each active day carries a zero-filled per-role breakdown over the canonical
``MemberRole`` order (reusing the ``RoleMemberCount`` contract from
``/memberships/stats`` and ``/orgs/stats``), giving a stable wire shape across the
in-memory and SQLite adapters. Only days with memberships are emitted (a client
maps them onto a calendar grid where absent days have zero activity), ordered
newest-first by ISO date for deterministic cross-backend paging.
``total``/``total_memberships`` and ``by_role`` describe the whole filtered scope
before the ``limit`` page. Optional ``org_id``/``role`` scopes narrow the same
derivation; an unknown-but-valid org yields a zero-filled 200 and bounds are
validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/membershipCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter
from typing import get_args
from uuid import UUID

from ..schemas.auth import MemberRole
from ..schemas.common import utcnow
from ..schemas.membership_calendar import MembershipCalendar, MembershipCalendarDay
from ..schemas.organization_stats import RoleMemberCount
from .base import BaseRepository
from .membership_feed import MembershipFeedRepository

_ROLES = tuple(get_args(MemberRole))
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived membership.
_ALL_MEMBERS = 10**9


class MembershipCalendarRepository(BaseRepository):
    def __init__(self, feed: MembershipFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(
        self,
        *,
        org_id: UUID | None = None,
        role: MemberRole | None = None,
        limit: int = 30,
    ) -> MembershipCalendar:
        """Build a fresh newest-first page of daily membership buckets."""
        # feed() derives every valid membership from the authoritative MEMBERS
        # collection (joined to organizations/users), so reusing it keeps the
        # calendar in agreement with the feed and the stats snapshot.
        feed = self.feed.feed(org_id=org_id, role=role, limit=_ALL_MEMBERS)
        items = feed.items

        overall_roles: Counter[str] = Counter(item.role for item in items)
        by_role = [
            RoleMemberCount(role=role_value, members=overall_roles.get(role_value, 0))
            for role_value in _ROLES
        ]

        # Group memberships by the UTC calendar day they were joined (ISO dates
        # sort chronologically).
        grouped: dict[str, list[str]] = {}
        for item in items:
            day = item.joined_at.date().isoformat()
            grouped.setdefault(day, []).append(item.role)

        days: list[MembershipCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_roles = Counter(grouped[day])
            days.append(
                MembershipCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_role=[
                        RoleMemberCount(role=role_value, members=day_roles.get(role_value, 0))
                        for role_value in _ROLES
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.joined_at, str(item.org_id), str(item.user_id)),
            default=None,
        )

        return MembershipCalendar(
            days=days[:limit],
            total=len(days),
            total_memberships=feed.total,
            by_role=by_role,
            newest_membership_at=newest.joined_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["MembershipCalendarRepository"]
