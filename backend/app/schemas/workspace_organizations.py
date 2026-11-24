"""Authoritative workspace organization-board contracts.

``GET /orgs/feed`` gives a newest-first stream of organizations and
``GET /orgs/{org_id}/overview`` gives one organization's identity, membership
totals and zero-filled role breakdown. A Workspaces management table needs the
per-organization view of *every* organization in one bounded page; requesting
those views one by one would be an N+1 round-trip risk and could read them at
different times. This snapshot fills that gap: one filterable page of
per-organization rows, each reusing the canonical single-organization overview
derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative ``ORGANIZATIONS``/
``MEMBERS``/``PROJECTS`` collections on every call: there is no second index to
maintain and removing the router leaves no collection behind. ``total`` counts
every organization before the ``limit`` page (matching ``/orgs/feed``), and the
zero-filled ``by_role`` breakdown reuses the canonical ``RoleMemberCount`` wire
shape ``/orgs/stats`` uses, so the two agree for the same optional ``org_id``
scope. That scope narrows only ``by_role``; the organization list and each row's
global ``counts``/``by_role`` stay global.

Mirrors ``frontend/src/types/workspaceOrganizations.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .organization_overview import OrganizationOverviewCounts
from .organization_stats import RoleMemberCount


class WorkspaceOrganizationRow(ContractModel):
    """One organization in the workspace board, derived from authoritative stores."""

    org_id: UUID
    name: NonEmptyStr
    slug: str
    created_at: Timestamp
    counts: OrganizationOverviewCounts
    by_role: list[RoleMemberCount] = Field(default_factory=list)


class WorkspaceOrganizationBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-organization snapshots.

    ``total`` counts every organization before paging and ``by_role`` is
    zero-filled over every canonical ``MemberRole``; an optional ``org_id`` scope
    narrows only that breakdown. Only ``organizations`` is narrowed by ``limit``.
    """

    organizations: list[WorkspaceOrganizationRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_role: list[RoleMemberCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceOrganizationBoard", "WorkspaceOrganizationRow"]
