/**
 * Authoritative workspace activity minute/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_minute_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 60×2 (UTC minute-of-hour ×
 * weekday/weekend) directory.
 * Cells are emitted minute-first (0 before 59), weekday-before-weekend with a
 * lowest-cell-first tie-break, sharing the minute and day-type vocabularies with
 * their profile directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one UTC-minute/day-type cell in the window. */
export interface WorkspaceMinuteDayTypeCount {
  minute: number;
  day_type: WorkspaceDayType;
  count: number;
}

/** Minute/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMinuteDayTypeEntry {
  domain: WorkspaceDomain;
  by_minute_day_type?: WorkspaceMinuteDayTypeCount[];
  peak_minute_day_type?: WorkspaceMinuteDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain minute/day-type directory with whole-scope values. */
export interface WorkspaceMinuteDayTypes {
  minute_day_types?: WorkspaceMinuteDayTypeEntry[];
  total_records: number;
  busiest_minute_day_type?: WorkspaceMinuteDayTypeCount | null;
  generated_at: Timestamp;
}
