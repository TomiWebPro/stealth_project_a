/**
 * Authoritative operation-domain overview contracts.
 * Mirrors backend/app/schemas/operation_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { OperationFeedItem } from "./operationFeed";
import type { OperationTypeCount } from "./operationStats";

/** Whole-scope operation-catalog totals derived from the authoritative catalog. */
export interface OperationDomainOverviewCounts {
  total: number;
  streaming: number;
  with_provider: number;
  without_provider: number;
  total_settings: number;
  unique_output_types: number;
}

/** An operation-catalog dashboard snapshot: stats-shared totals/breakdowns + recent operations. */
export interface OperationDomainOverview {
  counts: OperationDomainOverviewCounts;
  by_output_type?: OperationTypeCount[];
  by_input_type?: OperationTypeCount[];
  operations?: OperationFeedItem[];
  generated_at: Timestamp;
}
