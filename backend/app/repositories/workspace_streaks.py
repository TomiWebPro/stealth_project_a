"""Authoritative workspace activity-streak directory repository.

The directory aggregates the canonical per-domain ``calendar`` derivations so it
cannot drift: each domain's active-day set is read verbatim from its own
``/{domain}/calendar`` buckets (which ultimately come from that domain's
authoritative store), so removing the router leaves no second index behind. All
reads are fresh on every call.

An active day is a calendar day with a positive record count. ``current_streak``
counts consecutive active days ending on the repository clock's UTC date (zero
when today is inactive), ``longest_streak`` is the longest run of consecutive
active days, and ``active_days`` is the distinct active-day count — all bounded
by a trailing ``window`` (1..365, validated at the router). ``tone`` is derived
from the current streak. Every canonical domain is emitted in declaration order
with zero-filled values. An optional ``domain`` narrows to one domain; an
optional ``project_id`` is validated through ``ProjectRepository.get_or_raise``
for the shared 404 envelope and is forwarded only to the derivations with a
project axis (org/global domains are skipped, matching the other directories).

Mirrors ``frontend/src/types/workspaceStreaks.ts`` contracts.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import WorkspaceDomain
from ..schemas.workspace_streaks import (
    WorkspaceStreakEntry,
    WorkspaceStreakTone,
    WorkspaceStreaks,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))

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


def _tone(current: int) -> WorkspaceStreakTone:
    """Classify the current active-day streak into a coarse display tone."""
    if current == 0:
        return "inactive"
    if current < 3:
        return "emerging"
    if current < 7:
        return "consistent"
    return "strong"


def _streak_metrics(
    active_dates: set[date], anchor: date, window: int
) -> tuple[int, int, int]:
    """Return ``(current_streak, longest_streak, active_days)`` for one domain."""
    start = anchor - timedelta(days=window - 1)
    active = sorted(day for day in active_dates if start <= day <= anchor)
    active_set = set(active)

    current = 0
    cursor = anchor
    while cursor in active_set:
        current += 1
        cursor -= timedelta(days=1)

    longest = 0
    run = 0
    previous: date | None = None
    for day in active:
        run = run + 1 if previous is not None and day == previous + timedelta(days=1) else 1
        longest = max(longest, run)
        previous = day

    return current, longest, len(active)


class WorkspaceStreaksRepository(BaseRepository):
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

    def streaks(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
        window: int = 90,
    ) -> WorkspaceStreaks:
        """Build a fresh zero-filled directory of per-domain activity streaks."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace streak domain: {domain}")
        if window < 1:
            raise ValueError("window must be at least 1")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        anchor = self.clock().date()
        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        derived: dict[str, tuple[int, int, int]] = {}
        for name in selected:
            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            active_dates: set[date] = set()
            for day in calendar.days:  # type: ignore[attr-defined]
                if int(day.count) <= 0:
                    continue
                try:
                    active_dates.add(date.fromisoformat(day.date))
                except ValueError:  # pragma: no cover - calendars emit ISO dates
                    continue
            derived[name] = _streak_metrics(active_dates, anchor, window)

        entries: list[WorkspaceStreakEntry] = []
        for name in _DOMAINS:
            current, longest, active_days = derived.get(name, (0, 0, 0))
            entries.append(
                WorkspaceStreakEntry(
                    domain=name,
                    current_streak=current,
                    longest_streak=longest,
                    active_days=active_days,
                    tone=_tone(current),
                )
            )

        return WorkspaceStreaks(
            streaks=entries,
            active_domains=sum(1 for _, _, active in derived.values() if active > 0),
            longest_streak=max(
                (longest for _, longest, _ in derived.values()), default=0
            ),
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceStreaksRepository"]
