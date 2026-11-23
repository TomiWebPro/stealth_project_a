"""Authoritative workspace operational-health repository.

The snapshot derives every signal fresh from the authoritative collections —
the same stores ``/dashboard``, ``/providers/stats``, ``/jobs/stats`` and
``/extensions/stats`` read — so there is no second index to maintain and no
cached health to drift. Soft-deleted assets are excluded from storage usage so
the numbers agree with ``/assets`` and ``/assets/stats``.

``issues`` is a sorted list of canonical codes and ``ready`` is ``False`` only
when a blocking condition (no available provider or storage over quota) is
present; failed jobs and unsigned/unverified extensions are advisory.
"""

from __future__ import annotations

from uuid import UUID

from ..schemas.asset import Asset
from ..schemas.common import utcnow
from ..schemas.operation import Job
from ..schemas.provider import Extension, Provider
from ..schemas.workspace_health import (
    ExtensionHealthSummary,
    JobHealthSummary,
    ProviderHealthSummary,
    StorageHealthSummary,
    WorkspaceHealth,
)
from ..storage.base import Collections, DocumentStore
from .base import BaseRepository
from .projects import ProjectRepository

# Blocking conditions gate `ready`; the rest are advisory but still reported.
_BLOCKING_ISSUES = frozenset({"no_available_provider", "storage_over_quota"})


class WorkspaceHealthRepository(BaseRepository):
    def __init__(
        self,
        store: DocumentStore,
        projects: ProjectRepository,
        storage_quota_bytes: int,
        clock=utcnow,
    ) -> None:
        super().__init__(store, clock)
        self.projects = projects
        self.storage_quota_bytes = storage_quota_bytes

    def health(self, *, project_id: UUID | None = None) -> WorkspaceHealth:
        """Build a fresh workspace readiness snapshot from the authoritative stores.

        An unknown ``project_id`` raises ``NotFoundError`` so the shared 404
        envelope is used; malformed ids are rejected at the router (shared 422).
        Provider fleet and extension trust stay workspace-wide; only jobs and
        storage usage narrow to one project.
        """
        if project_id is not None:
            self.projects.get_or_raise(project_id)

        providers = self._load_all(Collections.PROVIDERS, Provider)
        jobs = [
            job
            for job in self._load_all(Collections.JOBS, Job)
            if project_id is None or job.project_id == project_id
        ]
        assets = [
            asset
            for asset in self._load_all(Collections.ASSETS, Asset)
            if asset.status != "deleted"
            and (project_id is None or asset.project_id == project_id)
        ]
        extensions = self._load_all(Collections.EXTENSIONS, Extension)

        provider_health = ProviderHealthSummary(
            total=len(providers),
            available=sum(1 for p in providers if p.status == "available"),
            degraded=sum(1 for p in providers if p.status == "degraded"),
            unavailable=sum(1 for p in providers if p.status == "unavailable"),
        )

        job_health = JobHealthSummary(
            total=len(jobs),
            queued=sum(1 for job in jobs if job.status == "queued"),
            running=sum(1 for job in jobs if job.status == "running"),
            failed=sum(1 for job in jobs if job.status == "failed"),
            active=sum(1 for job in jobs if job.status in ("queued", "running")),
        )

        used_bytes = sum(asset.storage.size_bytes for asset in assets)
        quota = self.storage_quota_bytes
        storage_health = StorageHealthSummary(
            used_bytes=used_bytes,
            quota_bytes=quota,
            utilization=round(used_bytes / quota, 4) if quota > 0 else 0.0,
            over_quota=quota > 0 and used_bytes > quota,
            object_count=len(assets),
        )

        extension_health = ExtensionHealthSummary(
            installed=len(extensions),
            enabled=sum(1 for ext in extensions if ext.status == "enabled"),
            signed=sum(1 for ext in extensions if ext.signed),
            verified=sum(1 for ext in extensions if ext.verified),
        )

        issues: list[str] = []
        if provider_health.available == 0:
            issues.append("no_available_provider")
        if storage_health.over_quota:
            issues.append("storage_over_quota")
        if job_health.failed > 0:
            issues.append("failed_jobs_present")
        issues.sort()

        return WorkspaceHealth(
            providers=provider_health,
            jobs=job_health,
            storage=storage_health,
            extensions=extension_health,
            issues=issues,
            ready=not any(code in _BLOCKING_ISSUES for code in issues),
            generated_at=self.clock(),
        )


__all__ = ["WorkspaceHealthRepository"]
