/**
 * Authoritative workspace activity month/minute directory contracts.
 * Mirrors backend/app/schemas/workspace_month_minutes.py — do not change one side without the other.
 * One request for a zero-filled per-domain 12×60 (January-first month × UTC minute) record-count directory.
 * Cells are emitted January-first, minute-ascending with a lowest-cell-first tie-break,
 * sharing the month and minute-of-hour vocabularies with their profile directories.
 * Completes the minute cross-tab row alongside month/hour, month/day-part,
 * month/weekday, month/day-type and month/week directories.
 */

import type { WorkspaceDomain } from "./workspaceDomains";
import type { WorkspaceMonth } from "./workspaceMonths";
import type { Timestamp } from "./common";

/** Record count for one January-first-month/UTC-minute cell in the window. */
export interface WorkspaceMonthMinuteCount {
  month: WorkspaceMonth;
  minute: number;
  count: number;
}

/** Month/minute directory of one domain, from its own canonical feed derivation. */
export interface WorkspaceMonthMinuteEntry {
  domain: WorkspaceDomain;
  by_month_minute?: WorkspaceMonthMinuteCount[];
  peak_month_minute?: WorkspaceMonthMinuteCount | null;
  active_cells: number;
}

/** Zero-filled per-domain month/minute directory with whole-scope values. */
export interface WorkspaceMonthMinutes {
  month_minutes?: WorkspaceMonthMinuteEntry[];
  total_records: number;
  busiest_month_minute?: WorkspaceMonthMinuteCount | null;
  generated_at: Timestamp;
}
