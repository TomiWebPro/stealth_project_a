/**
 * Authoritative workspace activity ISO-week/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_iso_week_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 53×2 (ISO week-of-year ×
 * weekday/weekend) directory.
 * Cells are emitted week-first (w01 before w53), weekday-before-weekend with a
 * lowest-cell-first tie-break, sharing the ISO-week and day-type vocabularies
 * with their profile directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceWeek } from "./workspaceWeeks";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { Timestamp } from "./common";

/** Record count for one ISO-week/day-type cell in the window. */
export interface WorkspaceIsoWeekDayTypeCount {
  week: WorkspaceWeek;
  day_type: WorkspaceDayType;
  count: number;
}

/** ISO-week/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceIsoWeekDayTypeEntry {
  domain: WorkspaceDomain;
  by_week_day_type?: WorkspaceIsoWeekDayTypeCount[];
  peak_week_day_type?: WorkspaceIsoWeekDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain ISO-week/day-type directory with whole-scope values. */
export interface WorkspaceIsoWeekDayTypes {
  week_day_types?: WorkspaceIsoWeekDayTypeEntry[];
  total_records: number;
  busiest_week_day_type?: WorkspaceIsoWeekDayTypeCount | null;
  generated_at: Timestamp;
}
