/**
 * Authoritative workspace activity hour-of-day profile directory contracts.
 * Mirrors backend/app/schemas/workspace_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 0..23 UTC-hour record-count distribution.
 * Hours are plain integers in ascending order with a lowest-hour-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one UTC hour (0..23) within a domain's history window. */
export interface WorkspaceHourCount {
  hour: number;
  count: number;
}

/** Hour-of-day profile of one domain, from its own canonical feed derivation. */
export interface WorkspaceHourEntry {
  domain: WorkspaceDomain;
  by_hour?: WorkspaceHourCount[];
  peak_hour?: number | null;
  active_hours: number;
}

/** Zero-filled per-domain hour-of-day directory with whole-scope values. */
export interface WorkspaceHours {
  hours?: WorkspaceHourEntry[];
  total_records: number;
  busiest_hour?: number | null;
  generated_at: Timestamp;
}
