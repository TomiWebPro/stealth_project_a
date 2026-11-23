"""Authoritative workspace operational-health contracts.

``GET /api/v1/workspace/health`` is a single readiness snapshot for the desktop
shell: is at least one provider able to run work, is the job queue healthy, is
storage within quota and are installed extensions trustworthy. Each section is
derived fresh from the authoritative stores on every call (the same collections
``/dashboard``, ``/providers/stats``, ``/jobs/stats`` and ``/extensions/stats``
read), so there is no second index to drift and removing the router leaves no
collection behind.

``issues`` is a sorted list of canonical, machine-readable codes so a client can
render status without parsing prose. ``ready`` is ``True`` when no *blocking*
condition is present (an available provider and storage within quota); failed
jobs and untrusted extensions are reported as advisory issues but do not by
themselves make the workspace unready. ``storage.utilization`` is ``used_bytes /
quota_bytes`` rounded to four decimals and is ``0.0`` when the quota is zero.
Soft-deleted assets are excluded from storage usage so the snapshot agrees with
``/assets`` and ``/assets/stats``.

Mirrored in ``frontend/src/types/workspaceHealth.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp


class ProviderHealthSummary(ContractModel):
    """Provider-fleet availability derived from the authoritative provider store."""

    total: int = Field(ge=0)
    available: int = Field(ge=0)
    degraded: int = Field(ge=0)
    unavailable: int = Field(ge=0)


class JobHealthSummary(ContractModel):
    """Active/failed job counts derived from the authoritative job store."""

    total: int = Field(ge=0)
    queued: int = Field(ge=0)
    running: int = Field(ge=0)
    failed: int = Field(ge=0)
    active: int = Field(ge=0)


class StorageHealthSummary(ContractModel):
    """Storage usage versus the configured quota (live assets only)."""

    used_bytes: int = Field(ge=0)
    quota_bytes: int = Field(ge=0)
    utilization: float = Field(ge=0.0)
    over_quota: bool
    object_count: int = Field(ge=0)


class ExtensionHealthSummary(ContractModel):
    """Installed-extension trust flags derived from the authoritative store."""

    installed: int = Field(ge=0)
    enabled: int = Field(ge=0)
    signed: int = Field(ge=0)
    verified: int = Field(ge=0)


class WorkspaceHealth(ContractModel):
    """A workspace readiness snapshot from the authoritative stores.

    ``issues`` is sorted for deterministic cross-backend ordering. ``ready`` is
    ``False`` only when a blocking condition is reported (no available provider
    or storage over quota).
    """

    providers: ProviderHealthSummary
    jobs: JobHealthSummary
    storage: StorageHealthSummary
    extensions: ExtensionHealthSummary
    issues: list[str] = Field(default_factory=list)
    ready: bool
    generated_at: Timestamp


__all__ = [
    "ExtensionHealthSummary",
    "JobHealthSummary",
    "ProviderHealthSummary",
    "StorageHealthSummary",
    "WorkspaceHealth",
]
