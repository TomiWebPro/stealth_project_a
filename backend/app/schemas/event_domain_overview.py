"""Authoritative event-domain overview contracts.

The jobs/events screens need one compact snapshot for an "event stream"
dashboard card: the whole-scope event/job totals and the zero-filled event-type
and per-job breakdowns ``GET /events/stats`` computes, the whole-scope newest-event
recency, and a few newest events from ``GET /events/feed``. Requesting those
separately would mean several round trips and a chance of reading them at
different times; deriving the combined view on the backend — where ``JOB_EVENTS``
is authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the same authoritative event store the stats
and feed views read (no second index), so removing the router leaves no
collection behind. The counts, breakdowns and recency describe the whole filtered
scope and are never bounded by ``recent_limit``; only ``recent_events`` is a
bounded newest-first page. ``newest_event_at`` is ``None`` when the stream is
empty. An optional ``project_id`` narrows the entire snapshot to one project (an
unknown project uses the shared 404 envelope).

The counts/breakdowns are exactly ``/events/stats``' whole-scope view while the
recent page is exactly ``/events/feed``'s newest-first view; the feed omits
orphan events (whose parent job no longer exists), so in the presence of orphans
``recent_events`` is the attributed subset while ``counts`` still describes the
whole stream — the two source endpoints behave identically.

Mirrored in ``frontend/src/types/eventDomainOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .event_feed import EventFeedItem
from .event_stats import EventJobCount, EventTypeCount


class EventDomainOverviewCounts(ContractModel):
    """Whole-scope job-event totals derived from the authoritative store."""

    total_events: int = Field(ge=0)
    total_jobs: int = Field(ge=0)


class EventDomainOverview(ContractModel):
    """A job-event-domain dashboard snapshot from the authoritative store.

    ``counts``, ``by_type``, ``by_job`` and ``newest_event_at`` describe the whole
    filtered scope and agree with ``GET /events/stats``; ``recent_events`` is a
    bounded newest-first page from ``GET /events/feed``.
    """

    counts: EventDomainOverviewCounts
    by_type: list[EventTypeCount] = Field(default_factory=list)
    by_job: list[EventJobCount] = Field(default_factory=list)
    recent_events: list[EventFeedItem] = Field(default_factory=list)
    newest_event_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "EventDomainOverview",
    "EventDomainOverviewCounts",
]
