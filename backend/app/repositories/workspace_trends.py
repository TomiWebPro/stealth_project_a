"""Authoritative workspace activity-trend directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each pair of recent/prior record counts is read from a domain's own
``/{domain}/calendar`` active-day buckets (which ultimately come from that
domain's authoritative store), so removing the router leaves no second index
behind. All reads are fresh on every call.

Windows are anchored on the repository clock's UTC date: ``recent`` is the last
``window`` days including today and ``prior`` is the ``window`` days immediately
before it. Both windows are bounded by ``window`` (1..90, validated at the router)
and the direction label is derived from the two counts. Every canonical domain is
emitted in declaration order with zero-filled values. An optional ``domain``
narrows to one domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to the derivations with a project axis (org/global domains are skipped,
matching the stats/calendar/domain/feed/peak rollups).

Mirrors ``frontend/src/types/workspaceTrends.ts`` contracts.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_trends import WorkspaceTrend, WorkspaceTrendEntry, WorkspaceTrends
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))

# Calendar derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the other rollups.
_PROJECT_SCOPED = frozenset(
    {
        "activity",
        "asset",
        "collaboration",
        "comment",
        "conversation",
        "event",
        "job",
        "lineage",
        "message",
        "orchestration",
        "pipeline",
        "publish",
        "retry",
        "search",
        "tag",
        "timeline",
        "upload",
        "version",
    }
)
# The calendars are derived on the fly and have no HTTP cap at the repository
# layer; an effectively unlimited limit makes sure every active day is read.
_ALL_DAYS = 10**9


def _direction(recent: int, prior: int) -> WorkspaceTrend:
    """Classify the movement from ``prior`` to ``recent`` activity."""
    if recent == 0 and prior == 0:
        return "inactive"
    if prior == 0:
        return "new"
    if recent > prior:
        return "up"
    if recent < prior:
        return "down"
    return "flat"


class WorkspaceTrendsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        calendars: dict[str, object],
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.calendars = calendars

    def trends(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 30,
    ) -> WorkspaceTrends:
        """Build a fresh zero-filled directory of per-domain activity trends."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace trend domain: {domain}")
        if window < 1:
            raise ValueError("window must be at least 1")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        anchor = self.clock().date()
        recent_start = anchor - timedelta(days=window - 1)
        prior_start = anchor - timedelta(days=2 * window - 1)
        prior_end = anchor - timedelta(days=window)

        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        counts: dict[str, tuple[int, int]] = {}
        for name in selected:
            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            recent = 0
            prior = 0
            for day in calendar.days:  # type: ignore[attr-defined]
                try:
                    day_date = date.fromisoformat(day.date)
                except ValueError:  # pragma: no cover - calendars emit ISO dates
                    continue
                if recent_start <= day_date <= anchor:
                    recent += int(day.count)
                elif prior_start <= day_date <= prior_end:
                    prior += int(day.count)
            counts[name] = (recent, prior)

        entries: list[WorkspaceTrendEntry] = []
        for name in _DOMAINS:
            recent, prior = counts.get(name, (0, 0))
            change = round((recent - prior) * 100 / prior, 1) if prior > 0 else 0.0
            entries.append(
                WorkspaceTrendEntry(
                    domain=name,
                    recent_count=recent,
                    prior_count=prior,
                    trend=_direction(recent, prior),
                    change_percent=change,
                )
            )

        return WorkspaceTrends(
            trends=entries,
            total_recent=sum(recent for recent, _ in counts.values()),
            total_prior=sum(prior for _, prior in counts.values()),
            trending_up=sum(
                1 for entry in entries if entry.trend == "up" and entry.domain in counts
            ),
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceTrendsRepository"]
