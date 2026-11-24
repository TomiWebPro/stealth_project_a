"""Authoritative workspace version-board contracts.

``GET /versions/feed`` gives a newest-first stream of asset version records and
``GET /assets/{asset_id}/versions/{version}/overview`` gives one version's
identity, parent asset/project context, currency flag and whole-asset version
activity. A management table needs the per-version view of *every* version record
in one bounded page; requesting those views one by one would be an N+1 round-trip
risk and could read them at different times. This snapshot fills that gap: one
filterable, newest-first page of per-version rows, each reusing the canonical
single-version overview derivation so the board cannot drift from it.

Everything is computed fresh from the authoritative ``ASSET_VERSIONS`` store on
every call: there is no second index to maintain and removing the router leaves
no collection behind. ``total`` and the ``by_version`` breakdown describe the
whole filtered scope and are never bounded by ``limit``; only ``versions`` is a
bounded page. ``by_version`` groups records by version number in ascending order
using the same ``VersionNumberCount`` wire shape ``/versions/stats`` uses, so the
breakdown agrees with that snapshot. Versions whose asset is soft-deleted or
unknown are excluded, matching ``/versions/feed`` and ``/versions/stats``.

Mirrors ``frontend/src/types/workspaceVersions.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .asset import AssetType
from .common import ContractModel, NonEmptyStr, Timestamp
from .version_overview import VersionOverviewCounts
from .version_stats import VersionNumberCount


class WorkspaceVersionRow(ContractModel):
    """One asset version in the workspace board, derived from authoritative stores."""

    asset_id: UUID
    project_id: UUID
    project_name: NonEmptyStr
    asset_name: NonEmptyStr
    asset_type: AssetType
    version: int = Field(ge=1)
    created_by: UUID
    created_at: Timestamp
    is_latest: bool
    counts: VersionOverviewCounts


class WorkspaceVersionBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-version snapshots.

    ``total`` and ``by_version`` describe the whole filtered scope (after the
    optional project filter) and agree with ``/versions/stats`` for the same
    scope; only ``versions`` is narrowed by ``limit``. The breakdown is ordered
    by ascending version number.
    """

    versions: list[WorkspaceVersionRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_version: list[VersionNumberCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceVersionBoard", "WorkspaceVersionRow"]
