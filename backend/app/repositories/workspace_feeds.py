"""Authoritative workspace feed-directory repository.

The directory aggregates the canonical per-domain ``feed`` and ``calendar``
derivations so it cannot drift: ``total`` is read verbatim from a domain's own
``/{domain}/feed`` whole-scope count and ``newest_day`` from its ``/{domain}/calendar``
newest active day (both ultimately from that domain's authoritative store), so
removing the router leaves no second index behind. All reads are fresh on every
call.

Every canonical domain is emitted in declaration order with zero-filled values.
An optional ``domain`` narrows to one domain; an optional ``project_id`` is
validated through ``ProjectRepository.get_or_raise`` for the shared 404 envelope
and is forwarded only to the derivations with a project axis (org/global domains
are skipped, since they have no project scope). Bounds are validated at the router
(shared 422 envelope).

Mirrors ``frontend/src/types/workspaceFeeds.ts`` contracts.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_feeds import WorkspaceFeedEntry, WorkspaceFeeds
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))

# Feed derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the stats/calendar
# rollups and the domain directory.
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
# The repo feeds are unbounded; the effectively unlimited limits make sure the
# whole-scope `total` is read before this directory reads its single headline.
_ALL_ITEMS = 10**9
_ALL_DAYS = 10**9


class TimelineFeedAdapter:
    """Expose the canonical timeline stream under the uniform ``feed`` name.

    ``GET /timeline`` is the timeline domain's feed but its repository method is
    named ``timeline``; the adapter lets the directory read every domain through
    one ``feed(project_id=..., limit=...)`` call without special-casing the loop.
    """

    def __init__(self, timeline: object) -> None:
        self.timeline = timeline

    def feed(self, *, project_id: UUID | None = None, limit: int = 50) -> object:
        return self.timeline.timeline(  # type: ignore[attr-defined]
            project_id=project_id, limit=limit
        )


class WorkspaceFeedsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        feeds: dict[str, object],
        calendars: dict[str, object],
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.feed_repos = feeds
        self.calendars = calendars

    def feeds(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
    ) -> WorkspaceFeeds:
        """Build a fresh zero-filled directory of per-domain feed size and recency."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace feed domain: {domain}")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        totals: dict[str, int] = {}
        days: dict[str, str | None] = {}
        for name in selected:
            feed_repo = self.feed_repos[name]
            if project_id is not None:
                snapshot = feed_repo.feed(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_ITEMS
                )
            else:
                snapshot = feed_repo.feed(limit=_ALL_ITEMS)  # type: ignore[attr-defined]
            totals[name] = int(snapshot.total)  # type: ignore[attr-defined]

            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            active_days = calendar.days  # type: ignore[attr-defined]
            days[name] = active_days[0].date if active_days else None

        entries = [
            WorkspaceFeedEntry(
                domain=name,
                total=totals.get(name, 0),
                newest_day=days.get(name),
            )
            for name in _DOMAINS
        ]
        latest = max((value for value in days.values() if value), default=None)
        return WorkspaceFeeds(
            feeds=entries,
            total_items=sum(totals.values()),
            latest_day=latest,
            generated_at=self.clock(),
        )


__all__ = ["TimelineFeedAdapter", "WorkspaceFeedsRepository"]
