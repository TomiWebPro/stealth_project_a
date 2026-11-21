"""Authoritative user/account feed repository.

The feed is derived fresh from the authoritative ``USERS`` collection — the same
store ``AuthRepository`` writes and ``UserStatsRepository`` aggregates — so it
can never drift from ``GET /users`` or ``GET /users/stats``. There is no persisted
feed or second index; removing this router leaves no collection behind.

A per-account ``membership_count`` is joined from the authoritative ``MEMBERS``
store. Membership documents carry an extra ``_org_id`` discriminator (the same
shape ``AuthRepository.list_members``, ``OrganizationStatsRepository`` and
``UserStatsRepository`` rebuild into ``Member`` models), so malformed or orphan
records are skipped. An optional ``org_id`` narrows only those membership counts
to one organization — the account list and ``total`` stay global, exactly as
``UserStatsRepository.stats`` behaves. Ordering is by descending
``(created_at, user_id)`` so the newest account comes first with a stable id
tie-break, and ``total`` counts the whole feed before the ``limit`` page is
applied. Bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/userFeed.ts`` contracts.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import ValidationError

from ..schemas.auth import Member, Organization, User
from ..schemas.common import utcnow
from ..schemas.user_feed import UserFeed, UserFeedItem
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository


class UserFeedRepository(BaseRepository):
    def __init__(self, store: DocumentStore, clock=utcnow) -> None:
        super().__init__(store, clock)

    def feed(self, *, org_id: UUID | None = None, limit: int = 50) -> UserFeed:
        """Build the newest-first account feed with authoritative membership joins.

        ``total`` counts every account before the ``limit`` page is applied.
        ``items`` holds at most ``limit`` entries in descending
        ``(created_at, user_id)`` order with a stable id tie-break. ``org_id``
        scopes only the joined membership counts; unknown organizations and
        malformed membership documents contribute nothing.
        """
        users = self._load_all(Collections.USERS, User)

        # Rebuild the organization set exactly as UserStatsRepository does: only
        # members of an existing organization are counted, and an org scope
        # narrows that set (an unknown org yields an empty set -> zero counts).
        organizations = self._load_all(Collections.ORGANIZATIONS, Organization)
        if org_id is not None:
            organizations = [org for org in organizations if org.id == org_id]
        org_ids = {org.id for org in organizations}

        membership_counts: dict[UUID, int] = {}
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
            if member_org_id not in org_ids:
                continue
            membership_counts[member.user_id] = membership_counts.get(member.user_id, 0) + 1

        users.sort(key=lambda user: (user.created_at, str(user.id)), reverse=True)

        items = [
            UserFeedItem(
                user_id=user.id,
                email=user.email,
                display_name=user.display_name,
                avatar_url=user.avatar_url,
                membership_count=membership_counts.get(user.id, 0),
                created_at=user.created_at,
            )
            for user in users
        ]

        return UserFeed(
            items=items[:limit],
            total=len(items),
            generated_at=self.clock(),
        )


__all__ = ["UserFeedRepository"]
