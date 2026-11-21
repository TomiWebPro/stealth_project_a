"""Authoritative membership feed repository.

The feed is derived fresh from the authoritative ``MEMBERS`` collection — the same
store ``AuthRepository.list_members`` reads — so it can never drift from
``GET /orgs/{id}/members``. There is no persisted feed or second index; removing
this router leaves no collection behind.

Membership documents carry an extra ``_org_id`` discriminator (the same shape
``AuthRepository.list_members``, ``OrganizationStatsRepository``,
``UserStatsRepository`` and ``MembershipOverviewRepository`` rebuild into
``Member`` models), so malformed records are skipped. Organization identity is
joined from the authoritative ``ORGANIZATIONS`` store; a membership whose org is
missing keeps the link with a stable "Unknown organization" fallback so one bad
org cannot drop a valid membership from the feed. Optional ``org_id``/``role``
scopes narrow the feed, and ``total`` counts every membership in scope before the
``limit`` page. Ordering is by descending ``(joined_at, org_id, user_id)`` with
stable id tie-breaks for deterministic cross-adapter ordering. Bounds are
validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/membershipFeed.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import ValidationError

from ..schemas.auth import Member, Organization, User
from ..schemas.common import utcnow
from ..schemas.membership_feed import MembershipFeed, MembershipFeedItem
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository


class MembershipFeedRepository(BaseRepository):
    def __init__(self, store: DocumentStore, clock=utcnow) -> None:
        super().__init__(store, clock)

    def feed(
        self,
        *,
        org_id: UUID | None = None,
        role: str | None = None,
        limit: int = 50,
    ) -> MembershipFeed:
        """Build the newest-first membership feed with authoritative org joins.

        ``total`` counts every membership in scope before the ``limit`` page is
        applied. ``items`` holds at most ``limit`` entries in descending
        ``(joined_at, org_id, user_id)`` order. Malformed membership documents
        are skipped; a missing org uses a stable "Unknown organization" fallback.
        """
        organizations = {
            org.id: org for org in self._load_all(Collections.ORGANIZATIONS, Organization)
        }
        users = {user.id: user for user in self._load_all(Collections.USERS, User)}

        items: list[MembershipFeedItem] = []
        for document in self.store.all(Collections.MEMBERS):
            raw_org_id = document.get("_org_id")
            if raw_org_id is None:
                continue
            try:
                member_org_id = UUID(str(raw_org_id))
                member = Member.model_validate(
                    {key: value for key, value in document.items() if key != "_org_id"}
                )
            except (KeyError, TypeError, ValueError, ValidationError):
                continue

            if org_id is not None and member_org_id != org_id:
                continue
            if role is not None and member.role != role:
                continue

            organization = organizations.get(member_org_id)
            org_name = organization.name if organization is not None else "Unknown organization"
            org_slug = organization.slug if organization is not None else "unknown"

            items.append(
                MembershipFeedItem(
                    org_id=member_org_id,
                    org_name=org_name,
                    org_slug=org_slug,
                    user_id=member.user_id,
                    email=member.email,
                    display_name=member.display_name,
                    avatar_url=(
                        users[member.user_id].avatar_url
                        if member.user_id in users
                        else None
                    ),
                    role=member.role,
                    joined_at=member.joined_at,
                )
            )

        items.sort(
            key=lambda item: (item.joined_at, str(item.org_id), str(item.user_id)),
            reverse=True,
        )

        return MembershipFeed(
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["MembershipFeedRepository"]
