"""Authoritative workspace domain-directory repository.

The directory aggregates the canonical per-domain ``stats`` and ``calendar``
derivations so it cannot drift: ``records`` is read verbatim from a domain's own
``/{domain}/stats`` headline and ``active_days`` from its ``/{domain}/calendar``
``total`` (both ultimately from that domain's authoritative store), so removing
the router leaves no second index behind. All reads are fresh on every call.

Every canonical domain is emitted in declaration order with zero-filled counts.
An optional ``domain`` narrows to one domain; an optional ``project_id`` is
validated through ``ProjectRepository.get_or_raise`` for the shared 404 envelope
and is forwarded only to the derivations with a project axis (org/global domains
are skipped). Bounds are validated at the router (shared 422 envelope).

Mirrors ``frontend/src/types/workspaceDomains.ts`` contracts.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_domains import (
    WorkspaceDomain,
    WorkspaceDomainEntry,
    WorkspaceDomains,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceDomain))

# Canonical headline field on each domain's stats snapshot. A single explicit
# mapping keeps the directory honest: it only reads the number each domain already
# publishes on its own stats endpoint, never inventing its own counting logic.
_HEADLINE: dict[str, str] = {
    "activity": "total_events",
    "asset": "total",
    "collaboration": "total_comments",
    "comment": "total_comments",
    "conversation": "total_conversations",
    "event": "total_events",
    "extension": "total_registered",
    "job": "total",
    "lineage": "total_relationships",
    "membership": "total_memberships",
    "message": "total",
    "orchestration": "total_runs",
    "organization": "total_organizations",
    "pipeline": "total_chains",
    "project": "total",
    "publish": "total_published",
    "retry": "total_retries",
    "search": "total_documents",
    "tag": "total_tags",
    "timeline": "total_entries",
    "upload": "total_tickets",
    "user": "total_users",
    "version": "total_versions",
}

# Derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the two rollups.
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
# The calendar repositories slice their own pages; an effectively unlimited limit
# yields every active day before the directory reads its whole-scope total.
_ALL_DAYS = 10**9


class WorkspaceDomainsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        stats_repos: dict[str, object],
        calendars: dict[str, object],
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.stats_repos = stats_repos
        self.calendars = calendars

    def domains(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
    ) -> WorkspaceDomains:
        """Build a fresh zero-filled directory of per-domain size and activity."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown derivation.
            raise ValueError(f"Unknown workspace domain: {domain}")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        records_by: dict[str, int] = {}
        days_by: dict[str, int] = {}
        for name in selected:
            stats_repo = self.stats_repos[name]
            snapshot = (
                stats_repo.stats(project_id=project_id)  # type: ignore[attr-defined]
                if project_id is not None
                else stats_repo.stats()  # type: ignore[attr-defined]
            )
            records_by[name] = int(getattr(snapshot, _HEADLINE[name]))

            calendar_repo = self.calendars[name]
            calendar = (
                calendar_repo.calendar(  # type: ignore[attr-defined]
                    project_id=project_id, limit=_ALL_DAYS
                )
                if project_id is not None
                else calendar_repo.calendar(limit=_ALL_DAYS)  # type: ignore[attr-defined]
            )
            days_by[name] = int(calendar.total)

        entries = [
            WorkspaceDomainEntry(
                domain=name,
                records=records_by.get(name, 0),
                active_days=days_by.get(name, 0),
            )
            for name in _DOMAINS
        ]
        return WorkspaceDomains(
            domains=entries,
            total_domains=len(selected),
            total_records=sum(records_by.values()),
            total_active_days=sum(days_by.values()),
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceDomainsRepository"]
