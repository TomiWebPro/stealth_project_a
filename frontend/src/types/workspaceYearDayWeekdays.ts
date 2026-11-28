/**
 * Authoritative workspace activity day-of-year/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_year_day_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 366×7 (day-of-year × weekday) directory.
 * Cells are emitted d001-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the day-of-year and weekday vocabularies with their profile directories.
 * Days: d001..d366 (d366 only fills on a leap day).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { WorkspaceYearDay } from "./workspaceYearDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-year/weekday cell in the window. */
export interface WorkspaceYearDayWeekdayCount {
  day: WorkspaceYearDay;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Day-of-year/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearDayWeekdayEntry {
  domain: WorkspaceDomain;
  by_year_day_weekday?: WorkspaceYearDayWeekdayCount[];
  peak_year_day_weekday?: WorkspaceYearDayWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-year/weekday directory with whole-scope values. */
export interface WorkspaceYearDayWeekdays {
  year_day_weekdays?: WorkspaceYearDayWeekdayEntry[];
  total_records: number;
  busiest_year_day_weekday?: WorkspaceYearDayWeekdayCount | null;
  generated_at: Timestamp;
}
