/**
 * Authoritative workspace activity ISO-week/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×60 (ISO week-of-year × UTC minute) record-count directory.
 * Cells are emitted w01-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the ISO-week and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside year/half-year/season/quarter/month/minute directories.
 * Weeks: w01..w53 (ISO week numbers; w53 only fills in 53-week years).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/UTC-minute cell in the window. */
export interface WorkspaceIsoWeekMinuteCount {
  week: WorkspaceWeek;
  minute: number;
  count: number;
}

/** ISO-week/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekMinuteEntry {
  domain: WorkspaceDomain;
  by_week_minute?: WorkspaceIsoWeekMinuteCount[];
  peak_week_minute?: WorkspaceIsoWeekMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/minute directory with whole-scope values. */
export interface WorkspaceIsoWeekMinutes {
  week_minutes?: WorkspaceIsoWeekMinuteEntry[];
  total_records: number;
  busiest_week_minute?: WorkspaceIsoWeekMinuteCount | null;
  generated_at: Timestamp;
}
