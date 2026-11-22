/**
 * Authoritative publish-domain overview contracts.
 * Mirrors backend/app/schemas/publish_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { PublishFeedItem } from "./publishFeed";
import type { PublishProjectCount, PublishVersionCount } from "./publishStats";

/** Whole-scope publish totals derived from the authoritative asset store. */
export interface PublishDomainOverviewCounts {
  total_published: number;
  total_bytes: number;
}

/** A publishing-domain dashboard snapshot: stats-shared totals/breakdowns + recent publications. */
export interface PublishDomainOverview {
  counts: PublishDomainOverviewCounts;
  by_version?: PublishVersionCount[];
  by_project?: PublishProjectCount[];
  recent_publishes?: PublishFeedItem[];
  newest_published_at?: Timestamp | null;
  generated_at: Timestamp;
}
