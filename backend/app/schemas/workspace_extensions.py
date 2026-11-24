"""Authoritative workspace extension-board contracts.

``GET /extensions/feed`` gives a newest-first stream of installed extensions and
``GET /extensions/{extension_id}/overview`` gives one extension's manifest identity,
trust flags and declared scope. An Extensions management table needs the per-
extension view of *every* installed extension in one bounded page; requesting those
views one by one would be an N+1 round-trip risk and could read them at different
times. This snapshot fills that gap: one filterable, newest-first page of per-
extension rows, each reusing the canonical single-extension overview derivation so
the board cannot drift from it.

Everything is computed fresh from the authoritative ``EXTENSIONS`` collection on
every call: there is no second index to maintain and removing the router leaves no
collection behind. ``total`` and the zero-filled ``by_status``/``by_type``
breakdowns describe the whole filtered scope and are never bounded by ``limit``;
only ``extensions`` is a bounded page. The breakdowns are zero-filled over the
canonical ``ExtensionStatus``/``ExtensionType`` literals using the same
``ExtensionStatusCount``/``ExtensionTypeCount`` wire shapes ``/extensions/stats``
uses, so they agree with that snapshot.

Mirrors ``frontend/src/types/workspaceExtensions.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, SemVer, Timestamp
from .extension_overview import ExtensionOverviewCounts
from .extension_stats import ExtensionStatusCount, ExtensionTypeCount
from .provider import ExtensionStatus, ExtensionType


class WorkspaceExtensionRow(ContractModel):
    """One installed extension in the workspace board, derived from authoritative stores."""

    extension_id: UUID
    manifest_id: NonEmptyStr
    name: NonEmptyStr
    version: SemVer
    publisher: NonEmptyStr
    type: ExtensionType
    status: ExtensionStatus
    signed: bool
    verified: bool
    installed_at: Timestamp
    counts: ExtensionOverviewCounts


class WorkspaceExtensionBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-extension snapshots.

    ``total``, ``by_status`` and ``by_type`` describe the whole filtered scope
    (after the optional type/status filters) and agree with ``/extensions/stats``
    for the same scope; only ``extensions`` is narrowed by ``limit``. Both
    breakdowns are zero-filled over every canonical extension status/type.
    """

    extensions: list[WorkspaceExtensionRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_status: list[ExtensionStatusCount] = Field(default_factory=list)
    by_type: list[ExtensionTypeCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceExtensionBoard", "WorkspaceExtensionRow"]
