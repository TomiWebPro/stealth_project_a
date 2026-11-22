"""Authoritative activity-domain overview contracts.

The workspace/home screens need one compact snapshot for an "activity" dashboard
card: the whole-scope event/participant counts and per-kind/per-project breakdowns
``GET /activity/stats`` computes, the newest-event recency signal and a few newest
events from ``GET /activity``. Requesting those separately would mean two round
trips and a chance of reading them at different times; deriving the combined view
on the backend — where the authoritative stores live — keeps every client reading
the same numbers.

Everything is computed fresh from the same event derivation as the activity feed
on every call: there is no second index to drift and removing the router leaves
no collection behind. The counts, breakdowns and recency describe the whole
filtered scope and are never bounded by ``recent_limit``; only ``recent_events``
is a bounded newest-first page. ``newest_event_at`` is ``None`` when the scope
holds no activity. An optional ``project_id`` narrows the entire snapshot to one
project (an unknown project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/activityDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .activity import ActivityEvent
from .activity_stats import ActivityKindCount, ActivityProjectCount
from .common import ContractModel, Timestamp


class ActivityDomainOverviewCounts(ContractModel):
    """Whole-scope activity totals derived from the authoritative event stream."""

    total_events: int = Field(ge=0)
    total_participants: int = Field(ge=0)


class ActivityDomainOverview(ContractModel):
    """An activity-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_kind``, ``by_project`` and ``newest_event_at`` describe the
    whole filtered scope and agree with ``GET /activity/stats``; ``recent_events``
    is a bounded newest-first page from ``GET /activity``.
    """

    counts: ActivityDomainOverviewCounts
    by_kind: list[ActivityKindCount] = Field(default_factory=list)
    by_project: list[ActivityProjectCount] = Field(default_factory=list)
    recent_events: list[ActivityEvent] = Field(default_factory=list)
    newest_event_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "ActivityDomainOverview",
    "ActivityDomainOverviewCounts",
]
