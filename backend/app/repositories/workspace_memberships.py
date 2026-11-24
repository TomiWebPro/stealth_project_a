"""Authoritative workspace membership-board repository.

The board reuses the canonical membership derivations so it cannot drift:
``MembershipFeedRepository.feed`` supplies the rows and their newest-first
``(joined_at, org_id, user_id)`` order (backing ``/memberships/feed``),
``MembershipStatsRepository.stats`` supplies the zero-filled ``by_role`` and
``by_organization`` breakdowns (backing ``/memberships/stats``), and
``MembershipOverviewRepository.overview`` supplies each resolvable row's
whole-scope activity counts (backing
``/orgs/{org_id}/members/{user_id}/overview``). All reads are fresh on every
call — there is no second index to maintain and removing the router leaves no
collection behind.

``total`` counts every membership in the filtered scope before the ``limit``
page. Unlike the single-membership overview, the feed keeps a membership whose
organization or user has since been deleted (with a stable fallback identity),
so the board uses the feed row for identity and falls back to zero counts when
the overview cannot resolve it; no valid feed row is dropped. An optional
``org_id``/``role`` scope narrows rows, total and breakdowns together, matching
the same filters on the feed and stats endpoints. Validation happens at the
router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..errors import NotFoundError
from ..schemas.common import utcnow
from ..schemas.membership_overview import MembershipOverviewCounts
from ..schemas.workspace_memberships import (
    WorkspaceMembershipBoard,
    WorkspaceMembershipRow,
)
from ..storage.base import DocumentStore
from .base import BaseRepository
from .membership_feed import MembershipFeedRepository
from .membership_overview import MembershipOverviewRepository
from .membership_stats import MembershipStatsRepository

# The feed caps its HTTP page (Query le=100); the repository itself has no cap, so
# an effectively unlimited limit yields every membership before the router's page.
_ALL_MEMBERSHIPS = 10**9
# Row projections do not need the overview's recent-project/comment pages; only
# identity and whole-scope counts are surfaced by the board.
_NO_RECENT = 0


class WorkspaceMembershipsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        membership_feed: MembershipFeedRepository,
        membership_stats: MembershipStatsRepository,
        membership_overview: MembershipOverviewRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.membership_feed = membership_feed
        self.membership_stats = membership_stats
        self.membership_overview = membership_overview

    def board(
        self,
        *,
        org_id: UUID | None = None,
        role: str | None = None,
        limit: int = 20,
    ) -> WorkspaceMembershipBoard:
        """Build a fresh, per-membership snapshot page from authoritative data."""
        # Reuse the canonical feed derivation so rows/order/total cannot drift
        # from /memberships/feed. Unbounded here; the router bounds `limit`.
        feed = self.membership_feed.feed(
            org_id=org_id, role=role, limit=_ALL_MEMBERSHIPS
        )
        # Reuse the stats derivation so both breakdowns agree with
        # /memberships/stats for the same optional org/role scope.
        stats = self.membership_stats.stats(org_id=org_id, role=role)  # type: ignore[arg-type]

        rows: list[WorkspaceMembershipRow] = []
        for item in feed.items[:limit]:
            # Prefer the canonical overview counts so a resolvable row agrees
            # with GET /orgs/{org_id}/members/{user_id}/overview. Orphan
            # memberships (deleted org/user) are kept by the feed but cannot be
            # resolved by the overview, so fall back to zero counts rather than
            # dropping a valid feed row or failing the whole board.
            try:
                counts = self.membership_overview.overview(
                    item.org_id, item.user_id, recent_limit=_NO_RECENT
                ).counts
            except NotFoundError:
                counts = MembershipOverviewCounts(
                    projects=0, conversations=0, comments=0, presence=0
                )
            rows.append(
                WorkspaceMembershipRow(
                    org_id=item.org_id,
                    org_name=item.org_name,
                    org_slug=item.org_slug,
                    user_id=item.user_id,
                    email=item.email,
                    display_name=item.display_name,
                    avatar_url=item.avatar_url,
                    role=item.role,
                    joined_at=item.joined_at,
                    counts=counts,
                )
            )

        return WorkspaceMembershipBoard(
            memberships=rows,
            total=feed.total,
            by_role=stats.by_role,
            by_organization=stats.by_organization,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceMembershipsRepository"]
