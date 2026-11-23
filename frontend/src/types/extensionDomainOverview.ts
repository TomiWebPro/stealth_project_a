/**
 * Authoritative extension-domain overview contracts.
 * Mirrors backend/app/schemas/extension_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ExtensionFeedItem } from "./extensionFeed";
import type {
  ExtensionPermissionStat,
  ExtensionStatusCount,
  ExtensionTypeCount,
} from "./extensionStats";

/** Whole-scope extension-fleet totals derived from the authoritative stores. */
export interface ExtensionDomainOverviewCounts {
  total_registered: number;
  total_installed: number;
  enabled: number;
  signed: number;
  verified: number;
  total_permissions: number;
  unique_permissions: number;
  total_capabilities: number;
}

/** An extension-fleet dashboard snapshot: stats-shared totals/breakdowns + an extensions page. */
export interface ExtensionDomainOverview {
  counts: ExtensionDomainOverviewCounts;
  by_type?: ExtensionTypeCount[];
  by_status?: ExtensionStatusCount[];
  by_permission?: ExtensionPermissionStat[];
  extensions?: ExtensionFeedItem[];
  generated_at: Timestamp;
}
