/**
 * Authoritative workspace activity minute-of-hour profile directory contracts.
 * Mirrors backend/app/schemas/workspace_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 0..59 UTC-minute record-count distribution.
 * Minutes are plain integers in ascending order with a lowest-minute-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one UTC minute (0..59) within a domain's history window. */
export interface WorkspaceMinuteCount {
  minute: number;
  count: number;
}

/** Minute-of-hour profile of one domain, from its own canonical feed derivation. */
export interface WorkspaceMinuteEntry {
  domain: WorkspaceDomain;
  by_minute?: WorkspaceMinuteCount[];
  peak_minute?: number | null;
  active_minutes: number;
}

/** Zero-filled per-domain minute-of-hour directory with whole-scope values. */
export interface WorkspaceMinutes {
  minutes?: WorkspaceMinuteEntry[];
  total_records: number;
  busiest_minute?: number | null;
  generated_at: Timestamp;
}
