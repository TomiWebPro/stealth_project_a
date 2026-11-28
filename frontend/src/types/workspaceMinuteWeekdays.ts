/**
 * Authoritative workspace activity minute/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_minute_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 60×7 (UTC minute × weekday) directory.
 * Cells are emitted minute-first (0..59), Monday-first with a lowest-cell-first
 * tie-break, sharing the minute-of-hour and weekday vocabularies with their
 * profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one UTC-minute/weekday cell in the window. */
export interface WorkspaceMinuteWeekdayCount {
  minute: number;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Minute/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMinuteWeekdayEntry {
  domain: WorkspaceDomain;
  by_minute_weekday?: WorkspaceMinuteWeekdayCount[];
  peak_minute_weekday?: WorkspaceMinuteWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain minute/weekday directory with whole-scope values. */
export interface WorkspaceMinuteWeekdays {
  minute_weekdays?: WorkspaceMinuteWeekdayEntry[];
  total_records: number;
  busiest_minute_weekday?: WorkspaceMinuteWeekdayCount | null;
  generated_at: Timestamp;
}
