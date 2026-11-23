/**
 * Authoritative workspace job-board contracts.
 * Mirrors backend/app/schemas/workspace_jobs.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { JobError, JobResult, JobStatus } from "./operation";
import type { JobOverviewCounts } from "./jobOverview";
import type { JobStatusCount } from "./jobStats";

/** One job in the workspace board, derived from the authoritative stores. */
export interface WorkspaceJobRow {
  job_id: Uuid;
  project_id: Uuid;
  project_name: string;
  operation_id: string;
  status: JobStatus;
  progress: number;
  attempt: number;
  created_by: Uuid;
  created_at: Timestamp;
  started_at?: Timestamp | null;
  finished_at?: Timestamp | null;
  result?: JobResult | null;
  error?: JobError | null;
  counts: JobOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-job snapshots. */
export interface WorkspaceJobBoard {
  jobs?: WorkspaceJobRow[];
  total: number;
  by_status?: JobStatusCount[];
  generated_at: Timestamp;
}
