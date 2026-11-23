"""Authoritative operation-domain overview contracts.

The operation catalog is the authoritative, versioned list of application-level
creative operations (``app.catalog.OPERATION_CATALOG``). Screens that browse the
catalog need one compact snapshot combining the aggregate metrics
``GET /operations/stats`` computes with a bounded deterministic page from
``GET /operations/feed``. Requesting those separately would mean two round trips
and a chance of reading them at different times; deriving the combined view on
the backend keeps every client reading the same numbers.

Everything is computed fresh from the authoritative catalog on every call: there
is no second index to drift. ``counts`` and the ``by_output_type``/``by_input_type``
breakdowns describe the whole filtered scope and are never bounded by ``limit``;
only ``operations`` is a bounded deterministic page in the same ascending
``(title, operation_id)`` order as ``/operations/feed``. The optional
``streaming``/``provider_id`` filters narrow the entire snapshot identically to
the stats and feed derivations (invalid filters use the shared 422 envelope).

Mirrored in ``frontend/src/types/operationDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .operation_feed import OperationFeedItem
from .operation_stats import OperationTypeCount


class OperationDomainOverviewCounts(ContractModel):
    """Whole-scope operation-catalog totals derived from the authoritative catalog."""

    total: int = Field(ge=0)
    streaming: int = Field(ge=0)
    with_provider: int = Field(ge=0)
    without_provider: int = Field(ge=0)
    total_settings: int = Field(ge=0)
    unique_output_types: int = Field(ge=0)


class OperationDomainOverview(ContractModel):
    """An operation-catalog dashboard snapshot from the authoritative catalog.

    ``counts``, ``by_output_type`` and ``by_input_type`` describe the whole
    filtered scope and agree with ``GET /operations/stats``; ``operations`` is a
    bounded deterministic page from ``GET /operations/feed``.
    """

    counts: OperationDomainOverviewCounts
    by_output_type: list[OperationTypeCount] = Field(default_factory=list)
    by_input_type: list[OperationTypeCount] = Field(default_factory=list)
    operations: list[OperationFeedItem] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "OperationDomainOverview",
    "OperationDomainOverviewCounts",
]
