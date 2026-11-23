/**
 * Authoritative retry-domain overview contracts.
 * Mirrors backend/app/schemas/retry_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { RetryFeedItem } from "./retryFeed";
import type { RetryProjectCount, RetryStatusCount } from "./retryStats";

/** Whole-scope retry totals derived from the authoritative retry ledger. */
export interface RetryDomainOverviewCounts {
  total_retries: number;
  total_jobs: number;
}

/** A retry-domain dashboard snapshot: stats-shared totals/breakdowns + a retry page. */
export interface RetryDomainOverview {
  counts: RetryDomainOverviewCounts;
  by_status?: RetryStatusCount[];
  by_project?: RetryProjectCount[];
  recent_retries?: RetryFeedItem[];
  newest_retry_at?: Timestamp | null;
  generated_at: Timestamp;
}
