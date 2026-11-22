"""Authoritative version-domain overview contracts.

The asset-browser and version-history screens need one compact snapshot for a
"versions" dashboard card: whole-scope version-record/versioned-asset/revision
totals, the same by-version and per-project breakdowns ``GET /versions/stats``
computes, version recency, and a few newest version records from
``GET /versions/feed``. Requesting those separately would mean two round trips
and a chance of reading them at different times; deriving the combined view on
the backend — where ``ASSET_VERSIONS`` is authoritative — keeps every client
reading the same numbers.

Everything is computed fresh from the authoritative asset version store on every
call: there is no second index to drift and removing the router leaves no
collection behind. Versions whose asset is soft-deleted or unknown are excluded
(matching ``/versions/stats`` and ``/versions/feed``), so the counts and the
per-project/per-version breakdowns cannot disagree. The counts, breakdowns and
recency describe the whole filtered scope and are never bounded by
``recent_limit``; only ``recent_versions`` is a bounded newest-first page.
``newest_version_at`` is ``None`` when the scope holds no version records. An
optional ``project_id`` narrows the entire snapshot to one project (an unknown
project uses the shared 404 envelope).

Mirrored in ``frontend/src/types/versionDomainOverview.ts`` — parity is enforced
by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .version_feed import VersionFeedItem
from .version_stats import VersionNumberCount, VersionProjectCount


class VersionDomainOverviewCounts(ContractModel):
    """Whole-scope version totals derived from the authoritative version store."""

    total_versions: int = Field(ge=0)
    total_assets: int = Field(ge=0)
    revisions: int = Field(ge=0)


class VersionDomainOverview(ContractModel):
    """A version-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_version``, ``by_project`` and ``newest_version_at`` describe
    the whole filtered scope and agree with ``GET /versions/stats``;
    ``recent_versions`` is a bounded newest-first page from ``GET /versions/feed``.
    """

    counts: VersionDomainOverviewCounts
    by_version: list[VersionNumberCount] = Field(default_factory=list)
    by_project: list[VersionProjectCount] = Field(default_factory=list)
    recent_versions: list[VersionFeedItem] = Field(default_factory=list)
    newest_version_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "VersionDomainOverview",
    "VersionDomainOverviewCounts",
]
