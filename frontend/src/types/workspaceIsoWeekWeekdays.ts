/**
 * Authoritative workspace activity ISO-week/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×7 (ISO week-of-year × weekday) directory.
 * Cells are emitted w01-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the ISO-week and weekday vocabularies with their profile directories.
 * Weeks: w01..w53 (ISO week numbers; w53 only fills in 53-week years).
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/weekday cell in the window. */
export interface WorkspaceIsoWeekWeekdayCount {
  week: WorkspaceWeek;
  weekday: WorkspaceWeekday;
  count: number;
}

/** ISO-week/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekWeekdayEntry {
  domain: WorkspaceDomain;
  by_week_weekday?: WorkspaceIsoWeekWeekdayCount[];
  peak_week_weekday?: WorkspaceIsoWeekWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/weekday directory with whole-scope values. */
export interface WorkspaceIsoWeekWeekdays {
  week_weekdays?: WorkspaceIsoWeekWeekdayEntry[];
  total_records: number;
  busiest_week_weekday?: WorkspaceIsoWeekWeekdayCount | null;
  generated_at: Timestamp;
}
