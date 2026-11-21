/**
 * Authoritative per-operation job feed contracts.
 * Mirrors backend/app/schemas/operation_job_feed.ts — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { JobFeedItem } from "./jobFeed";

/** A bounded, newest-first page of jobs for one operation with a total. */
export interface OperationJobFeed {
  operation_id: string;
  items?: JobFeedItem[];
  total: number;
  generated_at: Timestamp;
}
