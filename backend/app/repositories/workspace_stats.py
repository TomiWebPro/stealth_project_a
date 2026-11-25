"""Authoritative workspace statistics rollup repository.

The rollup aggregates the canonical per-domain ``stats`` derivations so it cannot
drift: every headline count comes from a domain's own stats repository (and
through it that domain's authoritative store), so removing the router leaves no
second index behind. All reads are fresh on every call.

``by_domain`` is zero-filled over the canonical domain order for deterministic
cross-backend output, and ``total`` is the sum of the per-domain headline counts
over the whole filtered scope. An optional ``domain`` narrows to one canonical
domain; an optional ``project_id`` is validated through
``ProjectRepository.get_or_raise`` for the shared 404 envelope and is forwarded
only to the stats derivations with a project axis (org/global domains are
skipped, since they have no project scope). Bounds are validated at the router
(shared 422 envelope).

Mirrors ``frontend/src/types/workspaceStats.ts`` contracts.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, get_args
from uuid import UUID

from ..schemas.common import utcnow
from ..schemas.workspace_stats import (
    WorkspaceStatCount,
    WorkspaceStats,
    WorkspaceStatsDomain,
)
from ..storage.base import DocumentStore
from .base import BaseRepository

if TYPE_CHECKING:  # pragma: no cover - typing only, avoids a package import cycle
    from .projects import ProjectRepository

_DOMAINS = tuple(get_args(WorkspaceStatsDomain))

# Canonical headline field on each domain's stats snapshot. A single, explicit
# mapping keeps the rollup honest: it never invents its own counting logic, it
# only reads the number each domain already publishes on its own stats endpoint.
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

# Stats derivations that expose a `project_id` axis. The five remaining domains
# (extension/membership/organization/project/user) are org- or global-scoped and
# are skipped when a project scope is requested, matching the calendar rollup.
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


class WorkspaceStatsRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        stats_repos: dict[str, object],
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.stats_repos = stats_repos

    def stats(
        self,
        *,
        domain: str | None = None,
        project_id: UUID | None = None,
    ) -> WorkspaceStats:
        """Build a fresh zero-filled rollup of per-domain headline counts."""
        if domain is not None and domain not in _DOMAINS:
            # Router validation normally catches this; guard the repository too so
            # a direct caller cannot index an unknown stats derivation.
            raise ValueError(f"Unknown workspace stats domain: {domain}")
        if project_id is not None:
            # Shared 404 envelope for an unknown project, matching /projects/{id}.
            self.projects.get_or_raise(project_id)

        selected = [domain] if domain is not None else list(_DOMAINS)
        if project_id is not None:
            selected = [name for name in selected if name in _PROJECT_SCOPED]

        counts: dict[str, int] = {}
        for name in selected:
            snapshot = (
                self.stats_repos[name].stats(project_id=project_id)  # type: ignore[attr-defined]
                if project_id is not None
                else self.stats_repos[name].stats()  # type: ignore[attr-defined]
            )
            counts[name] = int(getattr(snapshot, _HEADLINE[name]))

        by_domain = [
            WorkspaceStatCount(domain=name, count=counts.get(name, 0))
            for name in _DOMAINS
        ]
        return WorkspaceStats(
            by_domain=by_domain,
            total=sum(counts.values()),
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceStatsRepository"]
