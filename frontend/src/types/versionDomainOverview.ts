/**
 * Authoritative version-domain overview contracts.
 * Mirrors backend/app/schemas/version_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { VersionFeedItem } from "./versionFeed";
import type { VersionNumberCount, VersionProjectCount } from "./versionStats";

/** Whole-scope version totals derived from the authoritative version store. */
export interface VersionDomainOverviewCounts {
  total_versions: number;
  total_assets: number;
  revisions: number;
}

/** A version-domain dashboard snapshot: stats-shared totals/breakdowns + recent version records. */
export interface VersionDomainOverview {
  counts: VersionDomainOverviewCounts;
  by_version?: VersionNumberCount[];
  by_project?: VersionProjectCount[];
  recent_versions?: VersionFeedItem[];
  newest_version_at?: Timestamp | null;
  generated_at: Timestamp;
}
