"""Authoritative timeline-domain overview contracts.

The unified workspace timeline (``schemas/timeline``) derives a cross-domain
stream from the authoritative stores and ``GET /timeline/stats`` aggregates that
stream, but neither offers a single "what changed recently" dashboard snapshot.
This view combines the two: whole-scope entry/project totals and zero-filled
kind/project breakdowns plus recency from ``GET /timeline/stats``, and a bounded
newest-first entry page from ``GET /timeline``. Requesting those separately would
mean two round trips and a chance of reading them at different times; deriving
the combined view on the backend — where the stores are authoritative — keeps
every client reading the same numbers.

Everything is computed fresh from the authoritative timeline derivation on every
call: there is no second index to drift and removing the router leaves no
collection behind. The counts, breakdowns and recency always describe the whole
filtered scope and are never bounded by ``recent_limit`` or narrowed by ``kind``;
only ``recent_entries`` is a bounded newest-first page and only it is narrowed by
``kind``. An optional ``project_id`` narrows the entire snapshot to one project
(an unknown project uses the shared 404 envelope), matching both source views.
``newest_entry_at`` is ``None`` when the scope holds no entries.

Mirrored in ``frontend/src/types/timelineDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .timeline import TimelineEntry, TimelineKindCount
from .timeline_stats import TimelineProjectCount


class TimelineDomainOverviewCounts(ContractModel):
    """Whole-scope timeline totals derived from the authoritative stream."""

    total_entries: int = Field(ge=0)
    total_projects: int = Field(ge=0)


class TimelineDomainOverview(ContractModel):
    """A timeline-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_kind``, ``by_project`` and ``newest_entry_at`` describe the
    whole filtered scope and agree with ``GET /timeline/stats``;
    ``recent_entries`` is a bounded newest-first page from ``GET /timeline``
    (optionally narrowed to one kind).
    """

    counts: TimelineDomainOverviewCounts
    by_kind: list[TimelineKindCount] = Field(default_factory=list)
    by_project: list[TimelineProjectCount] = Field(default_factory=list)
    recent_entries: list[TimelineEntry] = Field(default_factory=list)
    newest_entry_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "TimelineDomainOverview",
    "TimelineDomainOverviewCounts",
]
