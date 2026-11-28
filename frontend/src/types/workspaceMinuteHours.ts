/**
 * Authoritative workspace activity minute/hour directory contracts.
 * Mirrors backend/app/schemas/workspace_minute_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 60×24 (UTC minute × hour) directory.
 * Cells are emitted minute-first (0..59), hour-second (0..23) with a lowest-cell-first
 * tie-break, sharing the minute-of-hour and hour-of-day vocabularies with their
 * profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one UTC-minute/hour cell in the window. */
export interface WorkspaceMinuteHourCount {
  minute: number;
  hour: number;
  count: number;
}

/** Minute/hour directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMinuteHourEntry {
  domain: WorkspaceDomain;
  by_minute_hour?: WorkspaceMinuteHourCount[];
  peak_minute_hour?: WorkspaceMinuteHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain minute/hour directory with whole-scope values. */
export interface WorkspaceMinuteHours {
  minute_hours?: WorkspaceMinuteHourEntry[];
  total_records: number;
  busiest_minute_hour?: WorkspaceMinuteHourCount | null;
  generated_at: Timestamp;
}
