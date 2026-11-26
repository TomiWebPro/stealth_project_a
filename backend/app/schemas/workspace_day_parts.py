"""Authoritative workspace activity day-part profile directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/feed`` record stream.
The calendar family of workspace directories answers "which date is each domain
most active" (weekday, month, season, day-type, …) and the hour directory answers
"at which UTC hour"; neither groups activity into the broad parts of the day a
studio team actually plans around. This directory fills that gap: a zero-filled,
deterministic per-domain four-part (night/morning/afternoon/evening) record-count
distribution derived fresh from those authoritative feeds (no second index to
drift; removing the router leaves no collection behind).

Parts are 6-hour UTC bands: ``night`` (00:00-05:59), ``morning`` (06:00-11:59),
``afternoon`` (12:00-17:59), ``evening`` (18:00-23:59). The canonical
``WorkspaceDomain`` literal is the single vocabulary shared with the other
workspace directories so a client can reuse its filter chips. The
``WorkspaceDayPart`` literal is the single vocabulary for the part buckets,
their peak labels and the whole-scope busiest label. Every bucket is emitted in
declaration order with a canonical night-first tie-break; the whole-scope values
describe the whole filtered scope and are never bounded by the domain filter.

Mirrors ``frontend/src/types/workspaceDayParts.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain

WorkspaceDayPart = Literal["night", "morning", "afternoon", "evening"]


class WorkspaceDayPartCount(ContractModel):
    """Record count for one day part within a domain's history window."""

    part: WorkspaceDayPart
    count: int = Field(ge=0)


class WorkspaceDayPartEntry(ContractModel):
    """Day-part profile of one canonical domain, from its own feed."""

    domain: WorkspaceDomain
    by_part: list[WorkspaceDayPartCount] = Field(default_factory=list)
    peak_part: WorkspaceDayPart | None = Field(default=None)
    active_parts: int = Field(ge=0)


class WorkspaceDayParts(ContractModel):
    """Zero-filled per-domain day-part directory with whole-scope values."""

    parts: list[WorkspaceDayPartEntry] = Field(default_factory=list)
    total_records: int = Field(ge=0)
    busiest_part: WorkspaceDayPart | None = Field(default=None)
    generated_at: Timestamp


__all__ = [
    "WorkspaceDayPart",
    "WorkspaceDayPartCount",
    "WorkspaceDayPartEntry",
    "WorkspaceDayParts",
]
