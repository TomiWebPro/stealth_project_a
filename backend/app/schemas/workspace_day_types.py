"""Authoritative workspace activity day-type profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"is each domain mostly active on weekdays or on weekends" — a coarse,
calendar-independent complement to the weekday, month and season directories.
This directory fills that gap: a zero-filled, deterministic per-domain
weekday/weekend record-count distribution per canonical domain, reusing those
calendar derivations directly (no second index to drift; removing the router
leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the other workspace calendar directories so a client can reuse its filter chips.
``WorkspaceDayType`` is the single 1..2 vocabulary (``weekday`` = Monday-Friday,
``weekend`` = Saturday-Sunday, stable string keys so the wire vocabulary is
identical on both sides). Every bucket is emitted in declaration order; the two
whole-scope values describe the whole filtered scope and are never bounded by the
domain filter.

Mirrors ``frontend/src/types/workspaceDayTypes.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceDayType = Literal["weekday", "weekend"]


class WorkspaceDayTypeCount(ContractModel):
    """Record count for one day type within a domain's history window."""

    day_type: WorkspaceDayType
    count: int = Field(ge=0)


class WorkspaceDayTypeEntry(ContractModel):
    """Day-type profile of one canonical domain, from its own calendar."""

    domain: WorkspaceDomain
    by_day_type: list[WorkspaceDayTypeCount] = Field(default_factory=list)
    peak_day_type: WorkspaceDayType | None = None
    active_day_types: int = Field(ge=0)


class WorkspaceDayTypes(ContractModel):
    """Zero-filled per-domain day-type directory with whole-scope values."""

    day_types: list[WorkspaceDayTypeEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_day_type: WorkspaceDayType | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayType",
    "WorkspaceDayTypeCount",
    "WorkspaceDayTypeEntry",
    "WorkspaceDayTypes",
]
