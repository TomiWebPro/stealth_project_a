/**
 * Authoritative workspace activity day-of-year/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_year_day_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 366×24 (day-of-year × UTC-hour) heatmap.
 * Cells are emitted day-first (d001..d366, leap-day aware via tm_yday), hour-ascending
 * with a lowest-cell-first tie-break, shared with the day-of-year profile directory.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYearDay } from "./workspaceYearDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-year/UTC-hour cell in the window. */
export interface WorkspaceYearDayHourCount {
  day: WorkspaceYearDay;
  hour: number;
  count: number;
}

/** Day-of-year/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearDayHourEntry {
  domain: WorkspaceDomain;
  by_year_day_hour?: WorkspaceYearDayHourCount[];
  peak_year_day_hour?: WorkspaceYearDayHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-year/hour directory with whole-scope values. */
export interface WorkspaceYearDayHours {
  year_day_hours?: WorkspaceYearDayHourEntry[];
  total_records: number;
  busiest_year_day_hour?: WorkspaceYearDayHourCount | null;
  generated_at: Timestamp;
}
