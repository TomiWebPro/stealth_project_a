/**
 * Authoritative workspace activity week-of-month/day-part directory contracts.
 * Mirrors backend/app/schemas/workspace_month_week_day_parts.py — do not change one side without the other.
 * One request for a zero-filled per-domain 5×4 (week-of-month × 6-hour day-part) record-count heatmap.
 * Cells are emitted wk1-first, night-first with a lowest-cell-first tie-break.
 * Weeks are canonical week-of-month keys (wk1..wk5: days 1-7, 8-14, 15-21,
 * 22-28, 29-31; wk5 is empty in short/non-leap Februaries), shared with the
 * week-of-month profile directory.
 */

import type { WorkspaceDayPart } from "./workspaceDayParts";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthWeek } from "./workspaceMonthWeeks";
import type { Timestamp } from "./common";

/** Record count for one week-of-month/day-part cell in the window. */
export interface WorkspaceMonthWeekDayPartCount {
  week: WorkspaceMonthWeek;
  part: WorkspaceDayPart;
  count: number;
}

/** Week-of-month/day-part heatmap of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthWeekDayPartEntry {
  domain: WorkspaceDomain;
  by_week_day_part?: WorkspaceMonthWeekDayPartCount[];
  peak_week_day_part?: WorkspaceMonthWeekDayPartCount | null;
  active_cells: number;
}

/** Zero-filled per-domain week-of-month/day-part directory with whole-scope values. */
export interface WorkspaceMonthWeekDayParts {
  week_day_parts?: WorkspaceMonthWeekDayPartEntry[];
  total_records: number;
  busiest_week_day_part?: WorkspaceMonthWeekDayPartCount | null;
  generated_at: Timestamp;
}
