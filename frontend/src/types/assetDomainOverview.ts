/**
 * Authoritative asset-domain overview contracts.
 * Mirrors backend/app/schemas/asset_domain_overview.py — do not change one side without the other.
 */

import type { AssetFeedItem } from "./assetFeed";
import type { AssetStatusCount, AssetTypeCount } from "./assetStats";
import type { Timestamp } from "./common";

/** Whole-scope inventory totals derived from the authoritative asset store. */
export interface AssetDomainOverviewCounts {
  total: number;
  total_size_bytes: number;
  total_versions: number;
}

/** An asset-domain dashboard snapshot: stats-shared totals/breakdowns + recent assets. */
export interface AssetDomainOverview {
  counts: AssetDomainOverviewCounts;
  by_type?: AssetTypeCount[];
  by_status?: AssetStatusCount[];
  recent_assets?: AssetFeedItem[];
  newest_asset_at?: Timestamp | null;
  generated_at: Timestamp;
}
