/**
 * Authoritative workspace activity day-of-month/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 31×7 (day-of-month × weekday) directory.
 * Cells are emitted d01-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the day-of-month and weekday vocabularies with their profile directories.
 * Days: d01..d31 (d29..d31 empty in short months).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthDay } from "./workspaceMonthDays";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one day-of-month/weekday cell in the window. */
export interface WorkspaceMonthDayWeekdayCount {
  day: WorkspaceMonthDay;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Day-of-month/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayWeekdayEntry {
  domain: WorkspaceDomain;
  by_day_weekday?: WorkspaceMonthDayWeekdayCount[];
  peak_day_weekday?: WorkspaceMonthDayWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-month/weekday directory with whole-scope values. */
export interface WorkspaceMonthDayWeekdays {
  day_weekdays?: WorkspaceMonthDayWeekdayEntry[];
  total_records: number;
  busiest_day_weekday?: WorkspaceMonthDayWeekdayCount | null;
  generated_at: Timestamp;
}
