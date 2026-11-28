/**
 * Authoritative workspace activity day-type/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_day_type_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 2×7 (weekday/weekend × Monday-first weekday) directory.
 * Cells are emitted day-type-first (weekday before weekend), Monday-first with a
 * lowest-cell-first tie-break, sharing the day-type and weekday vocabularies with
 * their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one day-type/weekday cell in the window. */
export interface WorkspaceDayTypeWeekdayCount {
  day_type: WorkspaceDayType;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Day-type/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceDayTypeWeekdayEntry {
  domain: WorkspaceDomain;
  by_day_type_weekday?: WorkspaceDayTypeWeekdayCount[];
  peak_day_type_weekday?: WorkspaceDayTypeWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-type/weekday directory with whole-scope values. */
export interface WorkspaceDayTypeWeekdays {
  day_type_weekdays?: WorkspaceDayTypeWeekdayEntry[];
  total_records: number;
  busiest_day_type_weekday?: WorkspaceDayTypeWeekdayCount | null;
  generated_at: Timestamp;
}
