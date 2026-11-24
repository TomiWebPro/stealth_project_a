"""Authoritative workspace user-board contracts.

``GET /users/feed`` gives a newest-first stream of accounts and
``GET /users/{user_id}/overview`` gives one user's identity, memberships and
whole-scope activity counts. A Workspaces management table needs the per-user view
of *every* account in one bounded page; requesting those views one by one would be
an N+1 round-trip risk and could read them at different times. This snapshot fills
that gap: one filterable page of per-user rows, each reusing the canonical
single-user overview derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative ``USERS``/``MEMBERS``/
``ORGANIZATIONS`` collections on every call: there is no second index to maintain
and removing the router leaves no collection behind. ``total`` counts every
account before the ``limit`` page (matching ``/users/feed``), and the zero-filled
``by_role`` breakdown reuses the canonical ``RoleMemberCount`` wire shape
``/users/stats`` uses, so the two agree for the same scope. An optional ``org_id``
narrows only the ``by_role`` breakdown (matching ``/users/stats?org_id=``); the
account list, each row's global ``counts``/``memberships`` and ``total`` stay
global.

Mirrors ``frontend/src/types/workspaceUsers.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Email, NonEmptyStr, Timestamp
from .organization_stats import RoleMemberCount
from .user_overview import UserMembership, UserOverviewCounts


class WorkspaceUserRow(ContractModel):
    """One account in the workspace board, derived from authoritative stores."""

    user_id: UUID
    email: Email
    display_name: NonEmptyStr
    avatar_url: str | None = None
    created_at: Timestamp
    counts: UserOverviewCounts
    memberships: list[UserMembership] = Field(default_factory=list)


class WorkspaceUserBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-user snapshots.

    ``total`` counts every account before paging and ``by_role`` is zero-filled
    over every canonical ``MemberRole``; an optional ``org_id`` scope narrows only
    ``by_role``. Only ``users`` is narrowed by ``limit``.
    """

    users: list[WorkspaceUserRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceUserBoard", "WorkspaceUserRow"]
