"""Authoritative collaboration-domain overview contracts.

The collaboration screens need one compact snapshot for a "collaboration"
dashboard card: the whole-scope presence/comment/participant totals and the
zero-filled presence-state and per-project breakdowns ``GET /collaboration/stats``
computes, the two newest-signal recency signals, and a few newest signals from
``GET /collaboration/feed``. Requesting those separately would mean several
round trips and a chance of reading them at different times; deriving the
combined view on the backend — where ``PRESENCE`` and ``COMMENTS`` are
authoritative — keeps every client reading the same numbers.

Everything is computed fresh from the same authoritative collaboration stores the
stats and feed views read (no second index), so removing the router leaves no
collection behind. The counts, breakdowns and recency signals describe the whole
filtered scope and are never bounded by ``recent_limit``; only
``recent_signals`` is a bounded newest-first page. The two recency fields are
``None`` when the corresponding collection is empty. An optional ``project_id``
narrows the entire snapshot to one project (an unknown project uses the shared
404 envelope).

Mirrored in ``frontend/src/types/collaborationDomainOverview.ts`` — parity is
enforced by ``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .collaboration_feed import CollaborationFeedItem
from .collaboration_stats import CollaborationProjectCount, PresenceStateCount
from .common import ContractModel, Timestamp


class CollaborationDomainOverviewCounts(ContractModel):
    """Whole-scope collaboration totals derived from the authoritative stores."""

    total_presence: int = Field(ge=0)
    total_comments: int = Field(ge=0)
    total_participants: int = Field(ge=0)


class CollaborationDomainOverview(ContractModel):
    """A collaboration-domain dashboard snapshot from the authoritative stores.

    ``counts``, ``by_state``, ``by_project`` and the recency signals describe the
    whole filtered scope and agree with ``GET /collaboration/stats``;
    ``recent_signals`` is a bounded newest-first page from
    ``GET /collaboration/feed``.
    """

    counts: CollaborationDomainOverviewCounts
    by_state: list[PresenceStateCount] = Field(default_factory=list)
    by_project: list[CollaborationProjectCount] = Field(default_factory=list)
    recent_signals: list[CollaborationFeedItem] = Field(default_factory=list)
    newest_presence_at: Timestamp | None = None
    newest_comment_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = [
    "CollaborationDomainOverview",
    "CollaborationDomainOverviewCounts",
]
