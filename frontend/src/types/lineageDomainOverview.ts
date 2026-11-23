/**
 * Authoritative lineage-domain overview contracts.
 * Mirrors backend/app/schemas/lineage_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { LineageFeedItem } from "./lineageFeed";
import type { LineageProjectCount, LineageTypeCount } from "./lineageStats";

/** Whole-scope lineage totals derived from the authoritative relationship store. */
export interface LineageDomainOverviewCounts {
  total_relationships: number;
  total_linked_assets: number;
}

/** A lineage-domain dashboard snapshot: stats-shared totals/breakdowns + recent links. */
export interface LineageDomainOverview {
  counts: LineageDomainOverviewCounts;
  by_type?: LineageTypeCount[];
  by_project?: LineageProjectCount[];
  recent_relationships?: LineageFeedItem[];
  newest_relationship_at?: Timestamp | null;
  generated_at: Timestamp;
}
