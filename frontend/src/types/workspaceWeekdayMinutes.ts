/**
 * Authoritative workspace activity weekday/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_weekday_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 7×60 (Monday-first weekday × UTC minute) record-count directory.
 * Cells are emitted Monday-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the weekday and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside year/half-year/season/quarter/month/ISO-week/week-of-month/day-of-month/minute directories.
 * Weekdays: mon..sun (Monday first).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one weekday/UTC-minute cell in the window. */
export interface WorkspaceWeekdayMinuteCount {
  weekday: WorkspaceWeekday;
  minute: number;
  count: number;
}

/** Weekday/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceWeekdayMinuteEntry {
  domain: WorkspaceDomain;
  by_weekday_minute?: WorkspaceWeekdayMinuteCount[];
  peak_weekday_minute?: WorkspaceWeekdayMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain weekday/minute directory with whole-scope values. */
export interface WorkspaceWeekdayMinutes {
  weekday_minutes?: WorkspaceWeekdayMinuteEntry[];
  total_records: number;
  busiest_weekday_minute?: WorkspaceWeekdayMinuteCount | null;
  generated_at: Timestamp;
}
