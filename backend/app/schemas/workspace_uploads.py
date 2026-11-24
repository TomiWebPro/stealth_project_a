"""Authoritative workspace upload-board contracts.

``GET /uploads/feed`` gives a newest-first stream of tickets and
``GET /uploads/{id}/overview`` gives one ticket's identity/lifecycle/byte
accounting. A management table needs the per-ticket view of *every* ticket in one
bounded page; requesting those views one by one would be an N+1 round-trip risk
and could read them at different times. This snapshot fills that gap: one
filterable, newest-first page of per-ticket rows, each reusing the canonical
single-upload overview derivation so the board cannot drift from
``/uploads/{id}/overview``.

Everything is computed fresh from the authoritative stores on every call: there
is no second index to maintain and removing the router leaves no collection
behind. ``total`` and the zero-filled ``by_status`` breakdown describe the whole
filtered scope and are never bounded by ``limit``; only ``uploads`` is a bounded
page. ``by_status`` buckets tickets by their canonical lifecycle state over the
``UploadStatus`` order, matching ``/uploads/stats``.

Mirrors ``frontend/src/types/workspaceUploads.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp
from .upload_overview import UploadOverviewCounts
from .upload_stats import UploadStatus, UploadStatusCount


class WorkspaceUploadRow(ContractModel):
    """One upload ticket in the workspace board, derived from authoritative stores."""

    upload_id: UUID
    project_id: UUID
    project_name: str
    filename: str
    content_type: str
    status: UploadStatus
    declared_size: int = Field(ge=0)
    size_bytes: int = Field(ge=0)
    bytes_remaining: int = Field(ge=0)
    progress: float = Field(ge=0.0, le=1.0)
    expired: bool
    created_at: Timestamp
    expires_at: Timestamp
    counts: UploadOverviewCounts


class WorkspaceUploadBoard(ContractModel):
    """A bounded, newest-first page of authoritative per-ticket snapshots.

    ``total`` and ``by_status`` describe the whole filtered scope (after the
    optional status/project filters) and agree with ``/uploads/stats`` for the
    unfiltered scope; only ``uploads`` is narrowed by ``limit``. The breakdown is
    zero-filled over the canonical upload status order.
    """

    uploads: list[WorkspaceUploadRow] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_status: list[UploadStatusCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["WorkspaceUploadBoard", "WorkspaceUploadRow"]
