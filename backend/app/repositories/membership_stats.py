"""Authoritative membership statistics repository.

Statistics are derived fresh from the authoritative ``MEMBERS`` and
``ORGANIZATIONS`` collections on every call, like ``OrganizationStatsRepository``
and ``UserStatsRepository``: there is no second index to drift and removing the
router leaves no collection behind.

Membership documents carry an extra ``_org_id`` discriminator, so they are
rebuilt into ``Member`` models the same way ``AuthRepository.list_members`` and
``MembershipFeedRepository`` do, and documents whose organization does not exist
(or that are malformed) are skipped. This makes the unscoped snapshot agree with
``GET /orgs/stats`` (same ``by_role``, ``by_organization`` and member total) and
``GET /users/stats`` (same membership total), so the three views cannot drift.

``by_role`` is zero-filled over the canonical member-role order and
``by_organization`` is sorted by descending member count then organization id
for deterministic cross-backend ordering. Optional ``org_id``/``role`` scopes
narrow the membership projection before aggregation; an unknown-but-valid org
yields a zero-filled 200 snapshot. Bounds are validated at the router (shared
422 envelope).

Mirrors ``frontend/src/types/membershipStats.ts`` contracts.
"""

from __future__ import annotations

from typing import get_args
from uuid import UUID

from pydantic import ValidationError

from ..schemas.auth import Member, MemberRole, Organization
from ..schemas.common import utcnow
from ..schemas.membership_stats import MembershipStats
from ..schemas.organization_stats import OrganizationMemberCount, RoleMemberCount
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository

_ROLES = tuple(get_args(MemberRole))


class MembershipStatsRepository(BaseRepository):
    def __init__(self, store: DocumentStore, clock=utcnow) -> None:
        super().__init__(store, clock)

    def stats(
        self,
        *,
        org_id: UUID | None = None,
        role: MemberRole | None = None,
    ) -> MembershipStats:
        """Build fresh membership metrics, optionally scoped to an org and/or role."""
        organizations = {
            org.id for org in self._load_all(Collections.ORGANIZATIONS, Organization)
        }
        if org_id is not None:
            organizations = {org_id} if org_id in organizations else set()

        records: list[tuple[UUID, Member]] = []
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
            if member_org_id not in organizations:
                continue
            if role is not None and member.role != role:
                continue
            records.append((member_org_id, member))

        role_counts = {current: 0 for current in _ROLES}
        org_counts = {current: 0 for current in organizations}
        users: set[UUID] = set()
        for member_org_id, member in records:
            role_counts[member.role] = role_counts.get(member.role, 0) + 1
            org_counts[member_org_id] = org_counts.get(member_org_id, 0) + 1
            users.add(member.user_id)

        by_role = [
            RoleMemberCount(role=current, members=role_counts.get(current, 0))
            for current in _ROLES
        ]
        by_organization = [
            OrganizationMemberCount(org_id=current_org_id, members=count)
            for current_org_id, count in sorted(
                org_counts.items(), key=lambda item: (-item[1], str(item[0]))
            )
        ]

        total_memberships = len(records)
        total_users = len(users)
        average = (
            round(total_memberships / total_users, 3) if total_users else 0.0
        )
        newest = max(
            (member.joined_at for _, member in records), default=None
        )

        return MembershipStats(
            total_memberships=total_memberships,
            total_organizations=len(organizations),
            total_users=total_users,
            by_role=by_role,
            by_organization=by_organization,
            average_memberships_per_user=average,
            newest_membership_at=newest,
            generated_at=self.clock(),
        )


__all__ = ["MembershipStatsRepository", "_ROLES"]
