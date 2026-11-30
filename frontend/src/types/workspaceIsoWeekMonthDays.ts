/**
 * Authoritative workspace activity ISO-week/day-of-month directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_month_days.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×31 (ISO week-of-year ×
 * day-of-month) directory.
 * Cells are emitted ISO-week-first (w01 before w53), then d01-first (d01
 * before d31), with a lowest-cell-first tie-break, sharing the ISO-week and
 * day-of-month vocabularies with their profile directories.
 */

import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceMonthDay } from "./workspaceMonthDays";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/day-of-month cell in the window. */
export interface WorkspaceIsoWeekMonthDayCount {
  iso_week: WorkspaceWeek;
  day: WorkspaceMonthDay;
  count: number;
}

/** ISO-week/day-of-month directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekMonthDayEntry {
  domain: WorkspaceDomain;
  by_iso_week_day?: WorkspaceIsoWeekMonthDayCount[];
  peak_iso_week_day?: WorkspaceIsoWeekMonthDayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/day-of-month directory with whole-scope values. */
export interface WorkspaceIsoWeekMonthDays {
  iso_week_days?: WorkspaceIsoWeekMonthDayEntry[];
  total_records: number;
  busiest_iso_week_day?: WorkspaceIsoWeekMonthDayCount | null;
  generated_at: Timestamp;
}
