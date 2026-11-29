/**
 * Authoritative workspace activity day-of-year/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_year_day_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 366×2 (day-of-year × weekday/weekend) record-count directory.
 * Cells are emitted d001-first, weekday-before-weekend with a lowest-cell-first tie-break,
 * sharing the day-of-year and day-type vocabularies with their profile directories.
 * Days use whole-year tm_yday numbering (d001..d366; d366 only fills on a leap
 * day). Completes the day-type cross-tab row alongside year-day/hour,
 * year-day/day-part and year-day/weekday directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceYearDay } from "./workspaceYearDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-year/day-type cell in the window. */
export interface WorkspaceYearDayDayTypeCount {
  day: WorkspaceYearDay;
  day_type: WorkspaceDayType;
  count: number;
}

/** Day-of-year/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceYearDayDayTypeEntry {
  domain: WorkspaceDomain;
  by_year_day_day_type?: WorkspaceYearDayDayTypeCount[];
  peak_year_day_day_type?: WorkspaceYearDayDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-year/day-type directory with whole-scope values. */
export interface WorkspaceYearDayDayTypes {
  year_day_day_types?: WorkspaceYearDayDayTypeEntry[];
  total_records: number;
  busiest_year_day_day_type?: WorkspaceYearDayDayTypeCount | null;
  generated_at: Timestamp;
}
