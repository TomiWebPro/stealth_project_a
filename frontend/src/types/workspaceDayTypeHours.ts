/**
 * Authoritative workspace activity day-type/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_day_type_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×24 (weekday/weekend × UTC-hour) heatmap.
 * Cells are emitted weekday-first, hour-ascending with a lowest-cell-first tie-break,
 * sharing the day-type vocabulary with the day-type profile directory.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { Timestamp } from "./common";

/** Record count for one day-type/UTC-hour cell in the window. */
export interface WorkspaceDayTypeHourCount {
  day_type: WorkspaceDayType;
  hour: number;
  count: number;
}

/** Day-type/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceDayTypeHourEntry {
  domain: WorkspaceDomain;
  by_day_type_hour?: WorkspaceDayTypeHourCount[];
  peak_day_type_hour?: WorkspaceDayTypeHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-type/hour directory with whole-scope values. */
export interface WorkspaceDayTypeHours {
  day_type_hours?: WorkspaceDayTypeHourEntry[];
  total_records: number;
  busiest_day_type_hour?: WorkspaceDayTypeHourCount | null;
  generated_at: Timestamp;
}
