/**
 * Authoritative workspace activity day-of-month/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 31×60 (day-of-month × UTC minute) record-count directory.
 * Cells are emitted d01-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the day-of-month and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside year/half-year/season/quarter/month/ISO-week/week-of-month/minute directories.
 * Days: d01..d31 (days 1..31 of the month).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthDay } from "./workspaceMonthDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-month/UTC-minute cell in the window. */
export interface WorkspaceMonthDayMinuteCount {
  day: WorkspaceMonthDay;
  minute: number;
  count: number;
}

/** Day-of-month/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayMinuteEntry {
  domain: WorkspaceDomain;
  by_day_minute?: WorkspaceMonthDayMinuteCount[];
  peak_day_minute?: WorkspaceMonthDayMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-month/minute directory with whole-scope values. */
export interface WorkspaceMonthDayMinutes {
  day_minutes?: WorkspaceMonthDayMinuteEntry[];
  total_records: number;
  busiest_day_minute?: WorkspaceMonthDayMinuteCount | null;
  generated_at: Timestamp;
}
