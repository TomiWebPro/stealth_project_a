/**
 * Authoritative workspace activity ISO-week/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_week_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×7 (w01..w53 ISO week-of-year ×
 * Monday-first weekday) directory.
 * Cells are emitted ISO-week-first (w01 before w53), Monday-first with a
 * lowest-cell-first tie-break, sharing the ISO-week and weekday vocabularies with
 * their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/weekday cell in the window. */
export interface WorkspaceWeekWeekdayCount {
  week: WorkspaceWeek;
  weekday: WorkspaceWeekday;
  count: number;
}

/** ISO-week/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceWeekWeekdayEntry {
  domain: WorkspaceDomain;
  by_week_weekday?: WorkspaceWeekWeekdayCount[];
  peak_week_weekday?: WorkspaceWeekWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/weekday directory with whole-scope values. */
export interface WorkspaceWeekWeekdays {
  week_weekdays?: WorkspaceWeekWeekdayEntry[];
  total_records: number;
  busiest_week_weekday?: WorkspaceWeekWeekdayCount | null;
  generated_at: Timestamp;
}
