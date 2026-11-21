"""Authoritative unified workspace timeline contracts.

Every domain already exposes its own ``/feed`` (assets, jobs, conversations,
messages, comments, uploads, …) and the workspace ``/activity`` feed merges the
asset/publish/job/comment event stream. What neither offers is one compact,
cross-domain "what changed recently" stream that a single UI panel can render
without wiring a dozen endpoints.

This is that stream. It is derived fresh from the authoritative stores on every
call (no second index; removing the router leaves no collection behind), merging
the newest projects/assets/jobs/conversations/messages/comments/uploads into one
deterministic, filterable, newest-first page. ``by_kind`` is zero-filled over the
canonical ``TimelineKind`` order so a client can build filter chips without a
separate counts request. ``tone`` mirrors the UI ``BadgeTone`` union so an entry
can drive a badge directly.

Mirrored in ``frontend/src/types/timeline.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from typing import Literal
from uuid import UUID

from pydantic import Field

from .common import ContractModel, Timestamp

TimelineKind = Literal[
    "project",
    "asset",
    "job",
    "conversation",
    "message",
    "comment",
    "upload",
]

# Mirrors the UI BadgeTone union so an entry's tone can be passed to a badge
# without a client-side remapping table.
TimelineTone = Literal["neutral", "success", "warning", "danger", "info", "accent"]


class TimelineEntry(ContractModel):
    """One cross-domain item in the unified workspace timeline.

    ``id`` is the authoritative entity id (stable across refetches) and ``kind``
    identifies which collection it came from; together they are a React key.
    ``project_id`` is the entity's project (for messages, the parent
    conversation's project). ``occurred_at`` is the domain's recency signal:
    creation time for most kinds, ``updated_at`` for conversations, ``last_seen``
    style recency where applicable. ``label``/``detail`` are pre-rendered display
    strings derived from the authoritative documents (never client state).
    """

    kind: TimelineKind
    id: UUID
    project_id: UUID | None = None
    occurred_at: Timestamp
    label: str
    detail: str | None = None
    tone: TimelineTone = "neutral"


class TimelineKindCount(ContractModel):
    """Zero-filled count of timeline entries for one canonical kind."""

    kind: TimelineKind
    count: int = Field(ge=0)


class Timeline(ContractModel):
    """Newest-first unified timeline plus per-kind counts and a whole-scope total.

    ``total`` is the number of matching entries before the ``limit`` page is
    applied; ``by_kind`` partitions that same scoped total. Both counts and the
    breakdown are never bounded by the page.
    """

    items: list[TimelineEntry] = Field(default_factory=list)
    total: int = Field(ge=0)
    by_kind: list[TimelineKindCount] = Field(default_factory=list)
    generated_at: Timestamp


__all__ = [
    "Timeline",
    "TimelineEntry",
    "TimelineKind",
    "TimelineKindCount",
    "TimelineTone",
]
