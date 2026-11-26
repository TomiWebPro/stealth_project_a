"""Authoritative workspace activity year-profile directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each domain's active-day record counts are read verbatim from its
own ``/{domain}/calendar`` buckets (which ultimately come from that domain's
authoritative store), so removing the router leaves no second index behind. All
reads are fresh on every call.

Each active calendar day (a day with a positive record count) contributes its
count to a stable relative-year bucket: ``y0`` is the anchor year (the year of
this call's clock), ``y1`` the year before it, and so on through ``y3``. The
history ``window`` caps the range at 1095 days (1..1095, validated at the
router), which can span at most four calendar years, so the four buckets always
suffice. ``peak_year`` is the year with the highest count (ties broken by
canonical y0-first order, ``None`` when the domain has no activity),
``active_years`` is the distinct year count, and the whole-scope
``total_records``/``busiest_year`` describe the whole filtered scope and are
never bounded by the domain filter. Every canonical domain is emitted in
declaration order with four zero-filled year buckets. An optional ``domain``
narrows to one domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to derivations with a project axis (org/global domains are skipped, matching
the other workspace directories).

Mirrors ``frontend/src/types/workspaceYears.ts`` contracts.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_years import (
    WorkspaceYear,
    WorkspaceYearCount,
    WorkspaceYearEntry,
    WorkspaceYears,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))
_YEARS = tuple(get_args(WorkspaceYear))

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


def _year_profile(
    buckets: list[int],
) -> tuple[list[WorkspaceYearCount], WorkspaceYear | None]:
    """Project year buckets into contracts and derive the peak year."""
    entries = [
        WorkspaceYearCount(year=year, count=count)
        for year, count in zip(_YEARS, buckets)
    ]
    peak: WorkspaceYear | None = None
    if sum(buckets) > 0:
        peak = _YEARS[max(range(len(_YEARS)), key=lambda i: (buckets[i], -i))]
    return entries, peak


class WorkspaceYearsRepository(BaseRepository):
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

    def years(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 365,
    ) -> WorkspaceYears:
        """Build a fresh zero-filled directory of per-domain year profiles."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace year domain: {domain}")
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

        # name -> (year buckets, distinct active years, total records)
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
            buckets = [0] * len(_YEARS)
            active_years: set[int] = set()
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
                index = anchor.year - active_date.year
                if not 0 <= index < len(_YEARS):  # pragma: no cover - window caps this
                    continue
                buckets[index] += count
                active_years.add(index)
            derived[name] = (buckets, len(active_years), sum(buckets))

        entries: list[WorkspaceYearEntry] = []
        for name in _DOMAINS:
            buckets, active_year_count, _ = derived.get(
                name, ([0] * len(_YEARS), 0, 0)
            )
            by_year, peak = _year_profile(buckets)
            entries.append(
                WorkspaceYearEntry(
                    domain=name,
                    by_year=by_year,
                    peak_year=peak,
                    active_years=active_year_count,
                )
            )

        # Whole-scope totals come from the derived (non-zero-filled) domains only.
        scope_buckets = [
            sum(buckets[i] for buckets, _, _ in derived.values())
            for i in range(len(_YEARS))
        ]
        _, busiest = _year_profile(scope_buckets)
        return WorkspaceYears(
            years=entries,
            total_records=sum(scope_buckets),
            busiest_year=busiest,
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceYearsRepository"]
