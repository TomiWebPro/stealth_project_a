"""Authoritative workspace activity half-year profile directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each domain's active-day record counts are read verbatim from its
own ``/{domain}/calendar`` buckets (which ultimately come from that domain's
authoritative store), so removing the router leaves no second index behind. All
reads are fresh on every call.

Each active calendar day (a day with a positive record count) contributes its
count to the matching half-year bucket ``h1`` (January-June) or ``h2``
(July-December). ``peak_half`` is the half with the highest count (ties broken by
canonical h1-first order, ``None`` when the domain has no activity),
``active_halves`` is the distinct half count, and the whole-scope
``total_records``/``busiest_half`` describe the whole filtered scope and are
never bounded by the domain filter. Every canonical domain is emitted in
declaration order with two zero-filled half buckets. An optional ``domain``
narrows to one domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to derivations with a project axis (org/global domains are skipped,
matching the other workspace directories).

Mirrors ``frontend/src/types/workspaceHalfYears.ts`` contracts.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_half_years import (
    WorkspaceHalfYear,
    WorkspaceHalfYearCount,
    WorkspaceHalfYearEntry,
    WorkspaceHalfYears,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_HALVES = tuple(get_args(WorkspaceHalfYear))

# Calendar derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the other directories.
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


def _half_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceHalfYearCount], WorkspaceHalfYear | None]:
    """Project half-year buckets into contracts and derive the peak half."""
    entries = [
        WorkspaceHalfYearCount(half=half, count=count)
        for half, count in zip(_HALVES, buckets)
    ]
    peak: WorkspaceHalfYear | None = None
    if sum(buckets) > 0:
        peak = _HALVES[max(range(len(_HALVES)), key=lambda i: (buckets[i], -i))]
    return entries, peak


class WorkspaceHalfYearsRepository(BaseRepository):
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

    def halves(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceHalfYears:
        """Build a fresh zero-filled directory of per-domain half-year profiles."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace half-year domain: {domain}")
        if window < 1:
            raise ValueError("window must be at least 1")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        anchor = self.clock().date()
        start = anchor - timedelta(days=window - 1)
        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        # name -> (half buckets, distinct active halves, total records)
        derived: dict[str, tuple[list[int], int, int]] = {}
        for name in selected:
            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            buckets = [0] * len(_HALVES)
            active_halves: set[int] = set()
            for day in calendar.days:  # type: ignore[attr-defined]
                count = int(day.count)
                if count <= 0:
                    continue
                try:
                    active_date = date.fromisoformat(day.date)
                except ValueError:  # pragma: no cover - calendars emit ISO dates
                    continue
                if not start <= active_date <= anchor:
                    continue
                half_index = (active_date.month - 1) // 6
                buckets[half_index] += count
                active_halves.add(half_index)
            derived[name] = (buckets, len(active_halves), sum(buckets))

        entries: list[WorkspaceHalfYearEntry] = []
        for name in _DOMAINS:
            buckets, active_half_count, _ = derived.get(name, ([0] * len(_HALVES), 0, 0))
            by_half, peak = _half_profile(buckets)
            entries.append(
                WorkspaceHalfYearEntry(
                    domain=name,
                    by_half=by_half,
                    peak_half=peak,
                    active_halves=active_half_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[i] for buckets, _, _ in derived.values())
            for i in range(len(_HALVES))
        ]
        _, busiest = _half_profile(scope_buckets)
        return WorkspaceHalfYears(
            halves=entries,
            total_records=sum(scope_buckets),
            busiest_half=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceHalfYearsRepository"]
