/**
 * Authoritative workspace activity week-of-month/hour heatmap directory contracts.
 * Mirrors backend/app/schemas/workspace_month_week_hours.py — do not change one side without the other.
 * One request for a zero-filled per-domain 5×24 (week-of-month × UTC hour) record-count heatmap.
 * Cells are emitted wk1-first, hour-ascending with a lowest-cell-first tie-break.
 * Weeks use the canonical WorkspaceMonthWeek vocabulary (wk1..wk5: days 1-7,
 * 8-14, 15-21, 22-28, 29-31; wk5 empty in short/non-leap Februaries), distinct
 * from ISO weeks, shared with the week-of-month profile and day-part directories.
 */

import type { WorkspaceMonthWeek } from "./workspaceMonthWeeks";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one week-of-month/UTC-hour cell in the window. */
export interface WorkspaceMonthWeekHourCount {
  week: WorkspaceMonthWeek;
  hour: number;
  count: number;
}

/** Week-of-month/hour heatmap of one canonical domain, from its own canonical feed derivation. */
export interface WorkspaceMonthWeekHourEntry {
  domain: WorkspaceDomain;
  by_month_week_hour?: WorkspaceMonthWeekHourCount[];
  peak_month_week_hour?: WorkspaceMonthWeekHourCount | null;
  active_cells: number;
}

/** Zero-filled per-domain week-of-month/hour directory with whole-scope values. */
export interface WorkspaceMonthWeekHours {
  month_week_hours?: WorkspaceMonthWeekHourEntry[];
  total_records: number;
  busiest_month_week_hour?: WorkspaceMonthWeekHourCount | null;
  generated_at: Timestamp;
}
