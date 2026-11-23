/**
 * Authoritative collaboration-domain overview contracts.
 * Mirrors backend/app/schemas/collaboration_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { CollaborationFeedItem } from "./collaborationFeed";
import type {
  CollaborationProjectCount,
  PresenceStateCount,
} from "./collaborationStats";

/** Whole-scope collaboration totals derived from the authoritative stores. */
export interface CollaborationDomainOverviewCounts {
  total_presence: number;
  total_comments: number;
  total_participants: number;
}

/** A collaboration-domain dashboard snapshot: stats-shared totals/breakdowns + recent signals. */
export interface CollaborationDomainOverview {
  counts: CollaborationDomainOverviewCounts;
  by_state?: PresenceStateCount[];
  by_project?: CollaborationProjectCount[];
  recent_signals?: CollaborationFeedItem[];
  newest_presence_at?: Timestamp | null;
  newest_comment_at?: Timestamp | null;
  generated_at: Timestamp;
}
