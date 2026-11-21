"""Authoritative unified timeline statistics contracts.

The unified workspace timeline (``schemas/timeline``) derives a cross-domain
stream from the authoritative stores. This snapshot aggregates that same stream
into metrics a UI can read without reproducing the derivation: how many entries
exist, how they are distributed across the canonical timeline kinds, how many
distinct projects participate, how entries are distributed per project and how
recent the newest entry is.

Everything is computed fresh from the authoritative timeline derivation on every
call: there is no second index to drift. ``by_kind`` is zero-filled over every
canonical ``TimelineKind`` order and ``by_project`` is sorted by descending entry
count, then project id for deterministic cross-backend ordering. An optional
``project_id`` narrows the same derivation to one project.

``TimelineKindCount`` is shared with the timeline feed so a kind bucket has the
same wire shape in both views. Mirrored in ``frontend/src/types/timelineStats.ts``
— parity is enforced by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .timeline import TimelineKindCount


class TimelineProjectCount(ContractModel):
    """Timeline activity recorded for one project."""

    project_id: UUID
    entries: int = Field(ge=0)


class TimelineStats(ContractModel):
    """Timeline metrics derived from the authoritative cross-domain stream.

    ``by_kind`` is zero-filled over every canonical timeline kind so a UI can read
    a bucket without guarding for a missing key. ``by_project`` lists only projects
    with at least one entry, sorted by descending entry count then project id.
    ``total_projects`` counts distinct projects with at least one entry in scope.
    ``newest_entry_at`` is ``None`` when there are no entries in scope.
    """

    total_entries: int = Field(ge=0)
    total_projects: int = Field(ge=0)
    by_kind: list[TimelineKindCount] = Field(default_factory=list)
    by_project: list[TimelineProjectCount] = Field(default_factory=list)
    newest_entry_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "TimelineProjectCount",
    "TimelineStats",
]
