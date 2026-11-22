/**
 * Authoritative tag-domain overview contracts.
 * Mirrors backend/app/schemas/tag_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { TagFeedItem } from "./tagFeed";
import type { TagProjectCount } from "./tagStats";

/** Whole-scope tag-index totals derived from the authoritative asset store. */
export interface TagDomainOverviewCounts {
  total_tags: number;
  tagged_assets: number;
  total_assignments: number;
  most_used_count: number;
}

/** A tag-domain dashboard snapshot: stats-shared totals/breakdown + recent tags. */
export interface TagDomainOverview {
  counts: TagDomainOverviewCounts;
  by_project?: TagProjectCount[];
  recent_tags?: TagFeedItem[];
  most_used_tag?: string | null;
  newest_tag_at?: Timestamp | null;
  generated_at: Timestamp;
}
