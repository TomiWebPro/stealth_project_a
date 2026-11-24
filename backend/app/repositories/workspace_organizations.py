"""Authoritative workspace organization-board repository.

The board reuses the canonical single-organization derivation so it cannot
drift: ``OrganizationOverviewRepository.overview`` supplies each row's identity,
whole-scope counts and zero-filled role breakdown, reading the same authoritative
``ORGANIZATIONS``/``MEMBERS``/``PROJECTS`` stores this repository pages over.
Rows are paged from the authoritative organization feed
``OrganizationFeedRepository.feed`` (backing ``/orgs/feed``), which orders
organizations by descending ``(created_at, org_id)`` with a deterministic id
tie-break across both storage adapters. The zero-filled ``by_role`` breakdown
reuses ``OrganizationStatsRepository.stats`` (backing ``/orgs/stats``) so it
agrees with that snapshot for the same optional ``org_id`` scope. All reads are
fresh on every call — there is no second index to maintain and removing the
router leaves no collection behind.

``total`` counts every organization before the ``limit`` page. The optional
``org_id`` filter narrows only ``by_role`` (matching ``/orgs/stats?org_id=``);
the organization list, per-row global counts/breakdowns and ``total`` stay
global (matching ``/orgs/feed``). Validation happens at the router (shared 422
envelope).
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_organizations import (
    WorkspaceOrganizationBoard,
    WorkspaceOrganizationRow,
)
from ..storage.base import DocumentStore
from .base import BaseRepository
from .organization_feed import OrganizationFeedRepository
from .organization_overview import OrganizationOverviewRepository
from .organization_stats import OrganizationStatsRepository

# The feed caps its HTTP page (Query le=100); the repository itself has no cap,
# so an effectively unlimited limit yields every organization before the router's page.
_ALL_ORGANIZATIONS = 10**9
# Row projections do not need the overview's recent-member/project pages; only
# identity, counts and the role breakdown are surfaced by the board.
_NO_RECENT = 0


class WorkspaceOrganizationsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        organization_feed: OrganizationFeedRepository,
        organization_overview: OrganizationOverviewRepository,
        organization_stats: OrganizationStatsRepository,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.organization_feed = organization_feed
        self.organization_overview = organization_overview
        self.organization_stats = organization_stats

    def board(
        self,
        *,
        org_id: UUID | None = None,
        limit: int = 20,
    ) -> WorkspaceOrganizationBoard:
        """Build a fresh, per-organization snapshot page from authoritative data."""
        # Reuse the canonical feed derivation so this board cannot drift from
        # /orgs/feed. Unbounded here; the router bounds `limit`. org_id scopes
        # only the stats breakdown, never the organization list.
        feed = self.organization_feed.feed(limit=_ALL_ORGANIZATIONS)
        # Reuse the stats derivation so by_role agrees with /orgs/stats for the
        # same optional org scope.
        by_role = self.organization_stats.stats(org_id=org_id).by_role

        rows: list[WorkspaceOrganizationRow] = []
        for item in feed.items[:limit]:
            # Feed items come from the authoritative ORGANIZATIONS store, so the
            # overview is always resolvable here. Reuse it verbatim for identity,
            # counts and role breakdown so each row agrees with
            # GET /orgs/{org_id}/overview.
            overview = self.organization_overview.overview(item.org_id, recent_limit=_NO_RECENT)
            rows.append(
                WorkspaceOrganizationRow(
                    org_id=overview.org_id,
                    name=overview.name,
                    slug=overview.slug,
                    created_at=overview.created_at,
                    counts=overview.counts,
                    by_role=overview.by_role,
                )
            )

        return WorkspaceOrganizationBoard(
            organizations=rows,
            total=len(feed.items),
            by_role=by_role,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceOrganizationsRepository"]
