/**
 * Authoritative workspace activity week-of-month/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_month_week_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 5×7 (week-of-month × weekday) directory.
 * Cells are emitted wk1-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the week-of-month and weekday vocabularies with their profile directories.
 * Weeks: wk1..wk5 (days 1-7, 8-14, 15-21, 22-28, 29-31; wk5 empty in short Februaries).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthWeek } from "./workspaceMonthWeeks";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one week-of-month/weekday cell in the window. */
export interface WorkspaceMonthWeekWeekdayCount {
  week: WorkspaceMonthWeek;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Week-of-month/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthWeekWeekdayEntry {
  domain: WorkspaceDomain;
  by_week_weekday?: WorkspaceMonthWeekWeekdayCount[];
  peak_week_weekday?: WorkspaceMonthWeekWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain week-of-month/weekday directory with whole-scope values. */
export interface WorkspaceMonthWeekWeekdays {
  week_weekdays?: WorkspaceMonthWeekWeekdayEntry[];
  total_records: number;
  busiest_week_weekday?: WorkspaceMonthWeekWeekdayCount | null;
  generated_at: Timestamp;
}
