"""Authoritative workspace user-board repository.

The board reuses the canonical single-user derivation so it cannot drift:
``UserOverviewRepository.overview`` supplies each row's identity, whole-scope
counts and organization memberships. Rows are paged from the authoritative user
feed ``UserFeedRepository.feed`` (backing ``/users/feed``), which orders accounts
by descending ``(created_at, user_id)`` with a deterministic id tie-break across
both storage adapters. The zero-filled ``by_role`` breakdown reuses
``UserStatsRepository.stats`` (backing ``/users/stats``) so it agrees with that
snapshot for the same optional ``org_id`` scope. All reads are fresh on every
call — there is no second index to maintain and removing the router leaves no
collection behind.

``total`` counts every account before the ``limit`` page. The optional ``org_id``
filter narrows only ``by_role`` (matching ``/users/stats?org_id=``); the account
list, per-row global counts/memberships and ``total`` stay global (matching
``/users/feed``). Validation happens at the router (shared 422 envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_users import WorkspaceUserBoard, WorkspaceUserRow
from ..storage.base import DocumentStore
from .base import BaseRepository
from .user_feed import UserFeedRepository
from .user_overview import UserOverviewRepository
from .user_stats import UserStatsRepository

# The feed caps its HTTP page (Query le=100); the repository itself has no cap, so
# an effectively unlimited limit yields every account before the router's page.
_ALL_USERS = 10**9
# Row projections do not need the overview's recent-project/comment pages; only
# identity, memberships and counts are surfaced by the board.
_NO_RECENT = 0


class WorkspaceUsersRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        user_feed: UserFeedRepository,
        user_overview: UserOverviewRepository,
        user_stats: UserStatsRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.user_feed = user_feed
        self.user_overview = user_overview
        self.user_stats = user_stats

    def board(
        self,
        *,
        org_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceUserBoard:
        """Build a fresh, per-account snapshot page from the authoritative derivation."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /users/feed. Unbounded here; the router bounds `limit`. org_id scopes
        # only the feed's joined membership counts, never the account list.
        feed = self.user_feed.feed(org_id=org_id, limit=_ALL_USERS)
        # Reuse the stats derivation so by_role agrees with /users/stats for the
        # same optional org scope.
        by_role = self.user_stats.stats(org_id=org_id).by_role

        rows: list[WorkspaceUserRow] = []
        for item in feed.items[:limit]:
            # Feed items come from the authoritative USERS store, so the overview
            # is always resolvable here. Reuse it verbatim for identity/counts/
            # memberships so each row agrees with GET /users/{user_id}/overview.
            overview = self.user_overview.overview(item.user_id, recent_limit=_NO_RECENT)
            rows.append(
                WorkspaceUserRow(
                    user_id=overview.user_id,
                    email=overview.email,
                    display_name=overview.display_name,
                    avatar_url=overview.avatar_url,
                    created_at=overview.created_at,
                    counts=overview.counts,
                    memberships=overview.memberships,
                )
            )

        return WorkspaceUserBoard(
            users=rows,
            total=len(feed.items),
            by_role=by_role,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceUsersRepository"]
