/**
 * Authoritative workspace activity week-of-month/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_month_week_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 5×60 (week-of-month × UTC minute) record-count directory.
 * Cells are emitted wk1-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the week-of-month and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside year/half-year/season/quarter/month/ISO-week/minute directories.
 * Weeks: wk1..wk5 (days 1-7, 8-14, 15-21, 22-28, 29-31).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthWeek } from "./workspaceMonthWeeks";
import type { Timestamp } from "./common";

/** Record count for one week-of-month/UTC-minute cell in the window. */
export interface WorkspaceMonthWeekMinuteCount {
  week: WorkspaceMonthWeek;
  minute: number;
  count: number;
}

/** Week-of-month/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthWeekMinuteEntry {
  domain: WorkspaceDomain;
  by_week_minute?: WorkspaceMonthWeekMinuteCount[];
  peak_week_minute?: WorkspaceMonthWeekMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain week-of-month/minute directory with whole-scope values. */
export interface WorkspaceMonthWeekMinutes {
  week_minutes?: WorkspaceMonthWeekMinuteEntry[];
  total_records: number;
  busiest_week_minute?: WorkspaceMonthWeekMinuteCount | null;
  generated_at: Timestamp;
}
