/**
 * Authoritative per-operation execution statistics contracts.
 * Mirrors backend/app/schemas/operation_execution_stats.py — do not change one side without the other.
 */

import type { JobStatusCount } from "./jobStats";
import type { Timestamp } from "./common";

/** Execution metrics for one catalog operation, derived from the job store. */
export interface OperationExecutionStats {
  operation_id: string;
  total: number;
  by_status?: JobStatusCount[];
  succeeded: number;
  failed: number;
  canceled: number;
  success_rate?: number;
  in_flight: number;
  completed: number;
  average_duration_seconds?: number | null;
  newest_job_at?: Timestamp | null;
  generated_at: Timestamp;
}
