"""Authoritative single timeline-entry overview contracts.

The unified workspace timeline (``schemas/timeline``) derives a cross-domain
stream from the authoritative stores and ``GET /timeline/stats`` aggregates that
stream, but neither offers a view of one individual entry with its joined
project context. This snapshot fills the last gap in the timeline domain: the
entry identity/lifecycle fields, a joined project name with an "Unknown project"
fallback, a project-scoped count block reusing the canonical ``TimelineKindCount``
buckets plus a workspace-wide context total, and a bounded newest-first page of
sibling entries from the same project reusing the canonical ``TimelineEntry``
wire shape.

An entry is addressed by a stable composite ``<kind>:<uuid>`` key (a project and
a message can conceptually share a UUID across collections, so the kind prefix
disambiguates). Everything is computed fresh from the authoritative timeline
derivation on every call: there is no second index to drift and removing the
router leaves no collection behind. The ``by_kind`` buckets and totals use the
exact same derivation as ``/timeline/stats`` (scoped to the entry's project), so
the overview cannot disagree with that snapshot. ``counts`` describe whole
scopes and are never bounded by ``recent_limit``; the sibling page is bounded
and newest-first with the feed's deterministic ``(occurred_at, kind, id)``
tie-break.

Mirrors ``frontend/src/types/timelineOverview.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import Field

from .common import ContractModel, NonEmptyStr, Timestamp
from .timeline import TimelineEntry, TimelineKind, TimelineKindCount, TimelineTone


class TimelineOverviewCounts(ContractModel):
    """Timeline totals for one entry's project, plus workspace context."""

    project_entries: int = Field(ge=0)
    project_kinds: int = Field(ge=0)
    workspace_entries: int = Field(ge=0)
    by_kind: list[TimelineKindCount] = Field(default_factory=list)


class TimelineOverview(ContractModel):
    """A single timeline-entry snapshot: identity, context, counts and siblings.

    ``counts`` are scoped to the viewed entry's project (``workspace_entries`` is
    the whole-workspace total) and are never bounded by ``recent_limit``.
    ``recent_entries`` is newest-first within that project and bounded by the page.
    """

    entry_key: NonEmptyStr
    kind: TimelineKind
    entry_id: UUID
    project_id: UUID | None = None
    project_name: str
    occurred_at: Timestamp
    label: NonEmptyStr
    detail: str | None = None
    tone: TimelineTone = "neutral"
    counts: TimelineOverviewCounts
    recent_entries: list[TimelineEntry] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = ["TimelineOverview", "TimelineOverviewCounts"]
