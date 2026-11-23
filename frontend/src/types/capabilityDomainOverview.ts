/**
 * Authoritative capability-domain overview contracts.
 * Mirrors backend/app/schemas/capability_domain_overview.py — do not change one side without the other.
 */

import type { CapabilityFeedItem } from "./capabilityFeed";
import type { Timestamp } from "./common";
import type {
  ProviderLocationCount,
  ProviderStatusCount,
} from "./providerStats";

/** Whole-scope capability-catalog totals derived from the authoritative stores. */
export interface CapabilityDomainOverviewCounts {
  total: number;
  in_catalog: number;
  provider_only: number;
  advertised: number;
  unadvertised: number;
  schema_aligned: number;
  schema_drifted: number;
}

/** A capability-domain dashboard snapshot: stats-shared totals/breakdowns + a catalog page. */
export interface CapabilityDomainOverview {
  counts: CapabilityDomainOverviewCounts;
  by_status?: ProviderStatusCount[];
  by_location?: ProviderLocationCount[];
  capabilities?: CapabilityFeedItem[];
  generated_at: Timestamp;
}
