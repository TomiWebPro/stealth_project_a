"""Authoritative workspace operation-board contracts.

``GET /operations/feed`` gives a deterministic page of operation cards,
``GET /operations/{operation_id}/overview`` gives one operation's catalog identity,
shape and provider bindings, and ``GET /operations/stats`` gives catalog-wide
asset-type breakdowns. An Operations management table needs the per-operation view
of *every* catalog operation in one bounded page; requesting those views one by one
would be an N+1 round-trip risk and could read them at different times. This
snapshot fills that gap: one filterable page of per-operation rows, each reusing
the canonical single-operation overview derivation so the board cannot drift from
it.

Everything is computed fresh from the authoritative versioned ``OPERATION_CATALOG``
and provider store on every call: there is no second index to maintain and removing
the router leaves no collection behind. Rows follow the canonical ``/operations/feed``
ascending ``(title, operation_id)`` order and ``total`` counts every operation in the
filtered scope before the bounded ``limit`` page. The zero-filled
``by_output_type``/``by_input_type``
breakdowns reuse the canonical ``OperationTypeCount`` wire shape ``/operations/stats``
uses, so they agree with that snapshot for the same optional ``streaming``/
``provider_id`` scope. Those filters narrow the same derivation used by
``/operations/feed`` and ``/operations/stats``, so rows, ``total`` and the breakdowns
all describe one consistent filtered scope while each row still agrees with
``/operations/{operation_id}/overview``.

Mirrors ``frontend/src/types/workspaceOperations.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, NonEmptyStr, SemVer, Timestamp
from .operation_overview import OperationOverviewCounts, OperationProviderBinding
from .operation_stats import OperationTypeCount


class WorkspaceOperationRow(ContractModel):
    """One catalog operation in the workspace board, derived authoritatively."""

    operation_id: NonEmptyStr
    title: NonEmptyStr
    description: str | None = None
    schema_version: SemVer
    input_types: list[str] = Field(default_factory=list)
    output_types: list[str] = Field(default_factory=list)
    setting_keys: list[NonEmptyStr] = Field(default_factory=list)
    streaming: bool
    provider_ids: list[NonEmptyStr] = Field(default_factory=list)
    provider_bindings: list[OperationProviderBinding] = Field(default_factory=list)
    counts: OperationOverviewCounts


class WorkspaceOperationBoard(ContractModel):
    """A bounded, deterministic page of authoritative per-operation snapshots.

    ``total`` counts every catalog operation in the filtered scope before paging.
    The zero-filled ``by_output_type``/``by_input_type`` breakdowns count how many
    operations consume/produce each asset-type string (matching ``/operations/stats``);
    the optional filters narrow rows, total and breakdowns together. Only
    ``operations`` is bounded by ``limit``.
    """

    operations: list[WorkspaceOperationRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_output_type: list[OperationTypeCount] = Field(default_factory=list)
    by_input_type: list[OperationTypeCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceOperationBoard", "WorkspaceOperationRow"]
