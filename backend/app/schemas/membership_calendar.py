"""Authoritative organization-membership calendar contracts.

``GET /memberships/feed`` projects every membership newest-first and
``GET /memberships/stats`` aggregates them, but neither groups them into calendar
days — the shape a "join activity" heatmap needs. This snapshot fills that gap:
memberships are bucketed by the UTC calendar day of their ``joined_at``, each day
carrying a zero-filled per-role breakdown, plus whole-scope totals and
newest-membership recency.

Everything is derived fresh from the same authoritative membership-feed
derivation as ``GET /memberships/feed`` on every call (no second index to drift;
removing the router leaves no collection behind). ``by_role`` reuses the canonical
``RoleMemberCount`` from ``/memberships/stats`` and ``/orgs/stats`` so the three
views cannot disagree. Only days that actually contain memberships are returned —
a client can map them onto a calendar grid where absent days have zero activity —
and they are ordered newest-first by ISO date so the page is deterministic across
the in-memory and SQLite adapters. ``total`` (active days), ``total_memberships``
and ``by_role`` describe the whole filtered scope before the ``limit`` page.

Optional ``org_id``/``role`` scopes narrow the same derivation: an
unknown-but-valid org yields a zero-filled 200 (matching the feed/stats), and a
malformed id/role or out-of-range limit uses the shared 422 envelope at the router.

Mirrored in ``frontend/src/types/membershipCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .organization_stats import RoleMemberCount


class MembershipCalendarDay(ContractModel):
    """Memberships joined on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)


class MembershipCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope membership totals.

    ``total`` is the number of distinct active days and ``total_memberships`` the
    number of memberships in scope, both before the ``limit`` page. ``by_role`` is
    a zero-filled breakdown over the whole filtered scope and is never bounded by
    the page. ``newest_membership_at`` is ``None`` when there are no memberships in
    scope.
    """

    days: list[MembershipCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_memberships: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    newest_membership_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["MembershipCalendar", "MembershipCalendarDay"]
