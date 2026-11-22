"""Authoritative upload-domain overview contracts.

The upload screens need one compact snapshot for an "uploads" dashboard card:
whole-scope ticket/byte totals, the same zero-filled pending/complete and
per-project breakdowns ``GET /uploads/stats`` computes, newest-ticket recency,
and a few newest tickets from ``GET /uploads/feed``. Requesting those separately
would mean two round trips and a chance of reading them at different times;
deriving the combined view on the backend — where ``UPLOADS`` is authoritative —
keeps every client reading the same numbers.

Everything is computed fresh from the authoritative upload store on every call:
there is no second index to drift and removing the router leaves no collection
behind. The counts, breakdowns and recency describe the whole filtered scope and
are never bounded by ``recent_limit``; only ``recent_uploads`` is a bounded
newest-first page. ``newest_upload_at`` is ``None`` when the scope holds no
tickets. An optional ``project_id`` narrows the entire snapshot to one project
(an unknown project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/uploadDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .upload_feed import UploadFeedItem
from .upload_stats import UploadProjectCount, UploadStatusCount


class UploadDomainOverviewCounts(ContractModel):
    """Whole-scope upload-ticket totals derived from the authoritative store."""

    total_tickets: int = Field(ge=0)
    pending: int = Field(ge=0)
    completed: int = Field(ge=0)
    bytes_uploaded: int = Field(ge=0)


class UploadDomainOverview(ContractModel):
    """An upload-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_status``, ``by_project`` and ``newest_upload_at`` describe
    the whole filtered scope and agree with ``GET /uploads/stats``;
    ``recent_uploads`` is a bounded newest-first page from ``GET /uploads/feed``.
    """

    counts: UploadDomainOverviewCounts
    by_status: list[UploadStatusCount] = Field(default_factory=list)
    by_project: list[UploadProjectCount] = Field(default_factory=list)
    recent_uploads: list[UploadFeedItem] = Field(default_factory=list)
    newest_upload_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "UploadDomainOverview",
    "UploadDomainOverviewCounts",
]
