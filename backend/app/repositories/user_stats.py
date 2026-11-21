"""Authoritative user/community statistics repository.

Statistics are derived from the authoritative auth document collections on every
call, like ``OrganizationStatsRepository`` and ``DashboardRepository``: there is
no second index to drift and removing the router leaves no collection behind.

The membership projection deliberately mirrors ``OrganizationStatsRepository``:
membership documents carry an extra ``_org_id`` discriminator, so they are
rebuilt into ``Member`` models the same way ``AuthRepository.list_members`` does,
and documents whose organization does not exist (or that are malformed) are
skipped. ``by_role`` is zero-filled over the canonical member-role order and
``by_organization`` is sorted by descending member count then organization id
for deterministic cross-backend ordering. An optional ``org_id`` narrows only
those membership breakdowns; user identity metrics stay global.

Mirrors ``frontend/src/types/userStats.ts`` contracts.
"""

from __future__ import annotations

from typing import get_args
from uuid import UUID

from pydantic import ValidationError

from ..schemas.auth import Member, MemberRole, Organization, User
from ..schemas.common import utcnow
from ..schemas.organization_stats import OrganizationMemberCount, RoleMemberCount
from ..schemas.user_stats import UserStats
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository

_ROLES = tuple(get_args(MemberRole))


class UserStatsRepository(BaseRepository):
    def __init__(self, store: DocumentStore, clock=utcnow) -> None:
        super().__init__(store, clock)

    def stats(self, *, org_id: UUID | None = None) -> UserStats:
        """Build fresh community metrics, optionally scoping memberships to an org."""
        users = self._load_all(Collections.USERS, User)
        organizations = [
            org
            for org in self._load_all(Collections.ORGANIZATIONS, Organization)
            if org_id is None or org.id == org_id
        ]
        org_ids = {org.id for org in organizations}

        member_records: list[tuple[UUID, Member]] = []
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
            member_records.append((member_org_id, member))

        role_counts = {role: 0 for role in _ROLES}
        org_counts = {org.id: 0 for org in organizations}
        for member_org_id, member in member_records:
            role_counts[member.role] = role_counts.get(member.role, 0) + 1
            org_counts[member_org_id] = org_counts.get(member_org_id, 0) + 1

        by_role = [
            RoleMemberCount(role=role, members=role_counts.get(role, 0))
            for role in _ROLES
        ]
        by_organization = [
            OrganizationMemberCount(org_id=current_org_id, members=count)
            for current_org_id, count in sorted(
                org_counts.items(), key=lambda item: (-item[1], str(item[0]))
            )
        ]

        total_users = len(users)
        total_memberships = len(member_records)
        average = (
            round(total_memberships / total_users, 3) if total_users else 0.0
        )
        newest_user = max(
            users, key=lambda user: (user.created_at, str(user.id)), default=None
        )

        return UserStats(
            total_users=total_users,
            with_avatar=sum(1 for user in users if user.avatar_url),
            total_memberships=total_memberships,
            by_role=by_role,
            by_organization=by_organization,
            average_memberships_per_user=average,
            newest_user_at=newest_user.created_at if newest_user else None,
            generated_at=self.clock(),
        )


__all__ = ["UserStatsRepository", "_ROLES"]
