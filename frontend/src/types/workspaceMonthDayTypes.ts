/**
 * Authoritative workspace activity month/day-type directory contracts.
 * Mirrors backend/app/schemas/workspace_month_day_types.py — do not change one side without the other.
 * One request for a zero-filled per-domain 12×2 (month-of-year ×
 * weekday/weekend) directory.
 * Cells are emitted month-first (jan before dec), weekday-before-weekend with a
 * lowest-cell-first tie-break, sharing the month and day-type vocabularies with
 * their profile directories.
 */

import type { WorkspaceDayType } from "./workspaceDayTypes";
import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonth } from "./workspaceMonths";
import type { Timestamp } from "./common";

/** Record count for one month/day-type cell in the window. */
export interface WorkspaceMonthDayTypeCount {
  month: WorkspaceMonth;
  day_type: WorkspaceDayType;
  count: number;
}

/** Month/day-type directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthDayTypeEntry {
  domain: WorkspaceDomain;
  by_month_day_type?: WorkspaceMonthDayTypeCount[];
  peak_month_day_type?: WorkspaceMonthDayTypeCount | null;
  active_cells: number;
}

/** Zero-filled per-domain month/day-type directory with whole-scope values. */
export interface WorkspaceMonthDayTypes {
  month_day_types?: WorkspaceMonthDayTypeEntry[];
  total_records: number;
  busiest_month_day_type?: WorkspaceMonthDayTypeCount | null;
  generated_at: Timestamp;
}
