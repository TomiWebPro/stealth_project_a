/**
 * Authoritative workspace retry-board contracts.
 * Mirrors backend/app/schemas/workspace_retries.py — do not change one side without the other.
 */

import type { JobStatus } from "./operation";
import type { Timestamp, Uuid } from "./common";
import type { RetryOverviewCounts } from "./retryOverview";
import type { RetryStatusCount } from "./retryStats";

/** One retried job in the workspace board, derived from authoritative stores. */
export interface WorkspaceRetryRow {
  job_id: Uuid;
  project_id: Uuid;
  project_name: string;
  operation_id: string;
  status: JobStatus;
  attempt: number;
  retries: number;
  retried_at: Timestamp;
  counts: RetryOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-retried-job snapshots. */
export interface WorkspaceRetryBoard {
  retries?: WorkspaceRetryRow[];
  total: number;
  by_status?: RetryStatusCount[];
  generated_at: Timestamp;
}
