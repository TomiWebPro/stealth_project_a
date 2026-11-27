/**
 * Authoritative workspace activity month/weekday directory contracts.
 * Mirrors backend/app/schemas/workspace_month_weekdays.py — do not change one side without the other.
 * One request for a zero-filled per-domain 12×7 (month × weekday) directory.
 * Cells are emitted January-first, Monday-first with a lowest-cell-first tie-break,
 * sharing the month and weekday vocabularies with their profile directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonth } from "./workspaceMonths";
import type { WorkspaceWeekday } from "./workspaceWeekdays";
import type { Timestamp } from "./common";

/** Record count for one month/weekday cell in the window. */
export interface WorkspaceMonthWeekdayCount {
  month: WorkspaceMonth;
  weekday: WorkspaceWeekday;
  count: number;
}

/** Month/weekday directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthWeekdayEntry {
  domain: WorkspaceDomain;
  by_month_weekday?: WorkspaceMonthWeekdayCount[];
  peak_month_weekday?: WorkspaceMonthWeekdayCount | null;
  active_cells: number;
}

/** Zero-filled per-domain month/weekday directory with whole-scope values. */
export interface WorkspaceMonthWeekdays {
  month_weekdays?: WorkspaceMonthWeekdayEntry[];
  total_records: number;
  busiest_month_weekday?: WorkspaceMonthWeekdayCount | null;
  generated_at: Timestamp;
}
