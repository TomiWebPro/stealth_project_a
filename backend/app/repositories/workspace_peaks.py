"""Authoritative workspace peak-activity directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each ``peak_day``/``peak_count`` pair is read verbatim from a
domain's own ``/{domain}/calendar`` active-day buckets (which ultimately come from
that domain's authoritative store), so removing the router leaves no second
index behind. All reads are fresh on every call.

Every canonical domain is emitted in declaration order with zero-filled values.
An optional ``domain`` narrows to one domain; an optional ``project_id`` is
validated through ``ProjectRepository.get_or_raise`` for the shared 404 envelope
and is forwarded only to the derivations with a project axis (org/global domains
are skipped, matching the stats/calendar rollups and the other directories).
Bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/workspacePeaks.ts`` contracts.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_peaks import WorkspacePeakEntry, WorkspacePeaks
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))

# Calendar derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the stats/calendar
# rollups and the domain/feed directories.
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


class WorkspacePeaksRepository(BaseRepository):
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

    def peaks(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
    ) -> WorkspacePeaks:
        """Build a fresh zero-filled directory of per-domain calendar peaks."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace peak domain: {domain}")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        peaks: dict[str, tuple[str, int] | None] = {}
        for name in selected:
            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            days = calendar.days  # type: ignore[attr-defined]
            # Latest ISO date wins ties so the result is deterministic across the
            # in-memory and SQLite adapters.
            best = max(days, key=lambda day: (day.count, day.date), default=None)
            peaks[name] = (best.date, best.count) if best is not None else None

        entries = []
        for name in _DOMAINS:
            peak = peaks.get(name)
            entries.append(
                WorkspacePeakEntry(
                    domain=name,
                    peak_day=peak[0] if peak is not None else None,
                    peak_count=peak[1] if peak is not None else 0,
                )
            )

        busiest = max(
            (peak for peak in peaks.values() if peak is not None),
            key=lambda peak: (peak[1], peak[0]),
            default=None,
        )
        return WorkspacePeaks(
            peaks=entries,
            total_peak_records=sum(
                peak[1] for peak in peaks.values() if peak is not None
            ),
            busiest_day=busiest[0] if busiest is not None else None,
            generated_at=self.clock(),
        )


__all__ = ["WorkspacePeaksRepository"]
