/**
 * Authoritative workspace activity month-day/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 31×24 (d01..d31 × UTC-hour) heatmap.
 * Cells are emitted day-first, hour-ascending with a lowest-cell-first tie-break.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthDay } from "./workspaceMonthDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-month/UTC-hour cell in the window. */
export interface WorkspaceMonthDayHourCount {
  day: WorkspaceMonthDay;
  hour: number;
  count: number;
}

/** Month-day/hour heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayHourEntry {
  domain: WorkspaceDomain;
  by_month_day_hour?: WorkspaceMonthDayHourCount[];
  peak_month_day_hour?: WorkspaceMonthDayHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain month-day/hour directory with whole-scope values. */
export interface WorkspaceMonthDayHours {
  month_day_hours?: WorkspaceMonthDayHourEntry[];
  total_records: number;
  busiest_month_day_hour?: WorkspaceMonthDayHourCount | null;
  generated_at: Timestamp;
}
