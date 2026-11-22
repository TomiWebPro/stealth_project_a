/**
 * Authoritative provider-domain overview contracts.
 * Mirrors backend/app/schemas/provider_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { ProviderFeedItem } from "./providerFeed";
import type {
  ProviderLocationCount,
  ProviderOperationStat,
  ProviderStatusCount,
} from "./providerStats";

/** Whole-scope provider-fleet totals derived from the authoritative store. */
export interface ProviderDomainOverviewCounts {
  total_providers: number;
  available: number;
  degraded: number;
  unavailable: number;
  total_capabilities: number;
  unique_operations: number;
}

/** A provider-fleet dashboard snapshot: stats-shared totals/breakdowns + a provider page. */
export interface ProviderDomainOverview {
  counts: ProviderDomainOverviewCounts;
  by_status?: ProviderStatusCount[];
  by_location?: ProviderLocationCount[];
  by_operation?: ProviderOperationStat[];
  providers?: ProviderFeedItem[];
  generated_at: Timestamp;
}
