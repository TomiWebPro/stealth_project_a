"""Authoritative organization-calendar repository.

The calendar buckets the same organization projection as
``OrganizationFeedRepository.feed`` by the UTC calendar day of each organization's
``created_at``, so the feed, the stats snapshot and this daily view cannot drift:
there is no second index to maintain and removing the router leaves no collection
behind.

Each active day carries a zero-filled per-activity breakdown over the canonical
``OrganizationActivity`` values (``active`` when the organization has at least one
member, ``empty`` otherwise), derived from the member counts the feed joins from
the authoritative ``MEMBERS`` store. Only days with organizations are emitted
(a client maps them onto a calendar grid where absent days have zero activity),
ordered newest-first by ISO date for deterministic cross-backend paging.
``total``/``total_organizations`` and ``by_activity`` describe the whole scope
before the ``limit`` page.

Mirrors ``frontend/src/types/organizationCalendar.ts`` contracts.
"""

from __future__ import annotations

from collections import Counter

from ..schemas.common import utcnow
from ..schemas.organization_calendar import (
    OrganizationActivity,
    OrganizationActivityCount,
    OrganizationCalendar,
    OrganizationCalendarDay,
)
from .base import BaseRepository
from .organization_feed import OrganizationFeedRepository

_ACTIVITIES = ("active", "empty")
# The feed caps its page at the HTTP layer (Query le=200); the repository itself
# has no cap, so an effectively unlimited limit yields every derived organization.
_ALL_ORGS = 10**9


class OrganizationCalendarRepository(BaseRepository):
    def __init__(self, feed: OrganizationFeedRepository, clock=utcnow) -> None:
        super().__init__(feed.store, clock)
        self.feed = feed

    def calendar(self, *, limit: int = 30) -> OrganizationCalendar:
        """Build a fresh newest-first page of daily organization buckets."""
        # feed() derives every organization from the authoritative ORGANIZATIONS
        # collection with member/project counts joined, so reusing it keeps the
        # calendar in agreement with the feed and the stats snapshot.
        feed = self.feed.feed(limit=_ALL_ORGS)
        items = feed.items

        def bucket(member_count: int) -> OrganizationActivity:
            return "active" if member_count > 0 else "empty"

        overall: Counter[str] = Counter(bucket(item.member_count) for item in items)
        by_activity = [
            OrganizationActivityCount(activity=activity, organizations=overall.get(activity, 0))
            for activity in _ACTIVITIES
        ]

        # Group organizations by the UTC calendar day they were created (ISO dates
        # sort chronologically).
        grouped: dict[str, list[int]] = {}
        for item in items:
            day = item.created_at.date().isoformat()
            grouped.setdefault(day, []).append(item.member_count)

        days: list[OrganizationCalendarDay] = []
        for day in sorted(grouped, reverse=True):
            day_activity = Counter(bucket(count) for count in grouped[day])
            days.append(
                OrganizationCalendarDay(
                    date=day,
                    count=len(grouped[day]),
                    by_activity=[
                        OrganizationActivityCount(
                            activity=activity, organizations=day_activity.get(activity, 0)
                        )
                        for activity in _ACTIVITIES
                    ],
                )
            )

        newest = max(
            items,
            key=lambda item: (item.created_at, str(item.org_id)),
            default=None,
        )

        return OrganizationCalendar(
            days=days[:limit],
            total=len(days),
            total_organizations=feed.total,
            by_activity=by_activity,
            newest_organization_at=newest.created_at if newest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["OrganizationCalendarRepository"]
