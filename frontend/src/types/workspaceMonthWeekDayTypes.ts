/**
 * Authoritative workspace activity week-of-month/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_month_week_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 5×2 (week-of-month × weekday/weekend) directory.
 * Cells are emitted wk1-first, weekday-before-weekend with a lowest-cell-first tie-break,
 * sharing the week-of-month and day-type vocabularies with their profile directories.
 * Weeks: wk1..wk5 (days 1-7, 8-14, 15-21, 22-28, 29-31; wk5 empty in short Februaries).
 * Completes the week-of-month cross-tab row alongside month-week/hour, month-week/day-part
 * and month-week/weekday directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthWeek } from "./workspaceMonthWeeks";
import type { Timestamp } from "./common";

/** Record count for one week-of-month/day-type cell in the window. */
export interface WorkspaceMonthWeekDayTypeCount {
  week: WorkspaceMonthWeek;
  day_type: WorkspaceDayType;
  count: number;
}

/** Week-of-month/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthWeekDayTypeEntry {
  domain: WorkspaceDomain;
  by_week_day_type?: WorkspaceMonthWeekDayTypeCount[];
  peak_week_day_type?: WorkspaceMonthWeekDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain week-of-month/day-type directory with whole-scope values. */
export interface WorkspaceMonthWeekDayTypes {
  week_day_types?: WorkspaceMonthWeekDayTypeEntry[];
  total_records: number;
  busiest_week_day_type?: WorkspaceMonthWeekDayTypeCount | null;
  generated_at: Timestamp;
}
