/**
 * Authoritative workspace event-board contracts.
 * Mirrors backend/app/schemas/workspace_events.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { EventOverviewCounts } from "./eventOverview";
import type { EventTypeCount } from "./eventStats";
import type { JobError, JobEventType, JobStatus } from "./operation";

/** One job event in the workspace board, derived from authoritative stores. */
export interface WorkspaceEventRow {
  job_id: Uuid;
  seq: number;
  type: JobEventType;
  operation_id: string;
  project_id: Uuid;
  project_name: string;
  status?: JobStatus | null;
  progress?: number | null;
  message?: string | null;
  asset_id?: Uuid | null;
  error?: JobError | null;
  timestamp: Timestamp;
  counts: EventOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-event snapshots. */
export interface WorkspaceEventBoard {
  events?: WorkspaceEventRow[];
  total: number;
  by_type?: EventTypeCount[];
  generated_at: Timestamp;
}
