"""Authoritative organization-calendar contracts.

``GET /orgs/calendar`` buckets the same authoritative organization projection
``GET /orgs/feed`` reads by the UTC calendar day of each organization's
``created_at``, so the feed, the stats snapshot and this daily view cannot drift:
there is no second index to maintain and removing the router leaves no collection
behind. It complements the newest-first feed and the aggregate snapshot with the
day-grid shape a heatmap or "workspace activity" panel needs.

Each active day carries a zero-filled per-activity breakdown over the canonical
``OrganizationActivity`` values — an organization created on that day is
``active`` when it already has at least one member and ``empty`` otherwise —
reusing the member counts the feed joins from the authoritative ``MEMBERS`` store.
Only days with organizations are emitted (a client maps them onto a calendar grid
where absent days have zero activity), ordered newest-first by ISO date for
deterministic cross-backend paging. ``total``/``total_organizations`` and
``by_activity`` describe the whole filtered scope before the ``limit`` page.

Mirrored in ``frontend/src/types/organizationCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp

OrganizationActivity = Literal["active", "empty"]


class OrganizationActivityCount(ContractModel):
    """Number of organizations created in one adoption-activity bucket."""

    activity: OrganizationActivity
    organizations: int = Field(ge=0)


class OrganizationCalendarDay(ContractModel):
    """Organizations created on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_activity: list[OrganizationActivityCount] = Field(default_factory=list)


class OrganizationCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope organization totals.

    ``total`` is the number of distinct active days and ``total_organizations``
    the number of organizations, both before the ``limit`` page. ``by_activity``
    is a zero-filled breakdown over the whole scope and is never bounded by the
    page. ``newest_organization_at`` is ``None`` when there are no organizations.
    """

    days: list[OrganizationCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_organizations: int = Field(ge=0)
    by_activity: list[OrganizationActivityCount] = Field(default_factory=list)
    newest_organization_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "OrganizationActivity",
    "OrganizationActivityCount",
    "OrganizationCalendar",
    "OrganizationCalendarDay",
]
