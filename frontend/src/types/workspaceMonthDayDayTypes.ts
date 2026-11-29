/**
 * Authoritative workspace activity day-of-month/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 31×2 (day-of-month × weekday/weekend) directory.
 * Cells are emitted d01-first, weekday-before-weekend with a lowest-cell-first tie-break,
 * sharing the day-of-month and day-type vocabularies with their profile directories.
 * Completes the day-type cross-tab row alongside month-day/hour, month-day/day-part
 * and month-day/weekday directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonthDay } from "./workspaceMonthDays";
import type { Timestamp } from "./common";

/** Record count for one day-of-month/day-type cell in the window. */
export interface WorkspaceMonthDayDayTypeCount {
  day: WorkspaceMonthDay;
  day_type: WorkspaceDayType;
  count: number;
}

/** Day-of-month/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayDayTypeEntry {
  domain: WorkspaceDomain;
  by_day_day_type?: WorkspaceMonthDayDayTypeCount[];
  peak_day_day_type?: WorkspaceMonthDayDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain day-of-month/day-type directory with whole-scope values. */
export interface WorkspaceMonthDayDayTypes {
  day_day_types?: WorkspaceMonthDayDayTypeEntry[];
  total_records: number;
  busiest_day_day_type?: WorkspaceMonthDayDayTypeCount | null;
  generated_at: Timestamp;
}
