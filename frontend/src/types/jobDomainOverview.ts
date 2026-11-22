/**
 * Authoritative job-domain overview contracts.
 * Mirrors backend/app/schemas/job_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { JobFeedItem } from "./jobFeed";
import type { JobStatusCount, OperationJobStat } from "./jobStats";

/** Whole-scope execution totals derived from the authoritative job store. */
export interface JobDomainOverviewCounts {
  total: number;
  in_flight: number;
  completed: number;
  success_rate?: number;
  average_duration_seconds?: number | null;
}

/** A job-domain dashboard snapshot: stats-shared totals/breakdowns + recent jobs. */
export interface JobDomainOverview {
  counts: JobDomainOverviewCounts;
  by_status?: JobStatusCount[];
  by_operation?: OperationJobStat[];
  recent_jobs?: JobFeedItem[];
  generated_at: Timestamp;
}
